export const signed = () => Boolean(sessionStorage.access);
export function logout() {
  sessionStorage.removeItem('access');
  sessionStorage.removeItem('refresh');
}

let refreshing;
async function refresh() {
  try {
    const tokens = await api('auth/refresh/', 'POST', {refresh:sessionStorage.refresh}, false);
    sessionStorage.access = tokens.access;
  } catch {
    logout();
    throw Error('Сессия истекла. Войдите снова.');
  } finally {
    refreshing = null;
  }
}

export async function api(path, method='GET', data, auth=true) {
  const headers = {'Content-Type':'application/json'};
  if (auth && signed()) headers.Authorization = 'Bearer ' + sessionStorage.access;
  const response = await fetch('/api/' + path, {method, headers, body:JSON.stringify(data)});
  if (response.status === 401 && auth && signed() && sessionStorage.refresh) {
    refreshing ||= refresh();
    await refreshing;
    headers.Authorization = 'Bearer ' + sessionStorage.access;
    return parse(await fetch('/api/' + path, {method,headers,body:JSON.stringify(data)}));
  }
  return parse(response);
}

async function parse(response) {
  if (response.status === 204) return;
  const body = await response.json();
  if (!response.ok) throw Error(body.detail || Object.entries(body).map(([k,v])=>k+' — '+v).join(' '));
  return body;
}

export async function all(path) {
  let items = [], page = 1, result;
  do {
    result = await api(path + (path.includes('?')?'&':'?') + 'page_size=100&page=' + page++);
    items.push(...result.results);
  } while (result.next);
  return items;
}
