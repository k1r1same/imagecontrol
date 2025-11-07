import { getAuthToken } from "./auth";

export function cx(...names: Array<string | false | null | undefined>) {
  return names.filter(Boolean).join(" ");
}

function formatParams(params: Record<string, any>) {
  // iterate of all the keys of params as an array,
  // map it to a new array of URL string encoded key,value pairs
  // join all the url params using an ampersand (&).
  return Object.keys(params)
    .map((key) => key + "=" + encodeURIComponent(params[key]))
    .join("&");
}

// convert a fetch result to a JSON object with error handling for fetch and json errors
async function convertToJSON(res: Response) {
  // Success: try JSON first, fall back to text
  if (res.ok) {
    try {
      return await res.clone().json();
    } catch {
      return await res.text();
    }
  }

  // Error: try to extract a useful message, otherwise throw a generic one.
  try {
    const data: any = await res.clone().json();
    const message = data?.message;
    if (typeof message === "string" && message.trim()) throw message;
  } catch (e) {
    if (typeof e === "string") throw e;
  }

  throw `请求失败 (${res.status})`;
}

// Helper code to make a get request. Default parameter of empty JSON Object for params.
// Returns a Promise to a JSON Object.
export async function get(endpoint: string, params: Record<string, any> = {}) {
  const hasParams = params && Object.keys(params).length > 0;
  const fullPath = hasParams ? `${endpoint}?${formatParams(params)}` : endpoint;

  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(fullPath, { headers })
    .then(convertToJSON)
    .catch((error) => {
      throw typeof error === "string" ? error : `GET request to ${fullPath} failed`;
    });
}

// Helper code to make a post request. Default parameter of empty JSON Object for params.
// Returns a Promise to a JSON Object.
export async function post(
  endpoint: string,
  params: Record<string, any> | FormData = {}
) {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const isFormData = typeof FormData !== "undefined" && params instanceof FormData;
  if (!isFormData) headers["Content-type"] = "application/json";

  return fetch(endpoint, {
    method: "post",
    headers,
    body: isFormData ? params : JSON.stringify(params),
  })
    .then(convertToJSON)
    .catch((error) => {
      throw error;
    });
}

// Helper code to make a put request. Default parameter of empty JSON Object for params.
// Returns a Promise to a JSON Object.
export async function put(endpoint: string, params: Record<string, any> = {}) {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(endpoint, {
    method: "put",
    headers,
    body: JSON.stringify(params),
  })
    .then(convertToJSON)
    .catch((error) => {
      throw error;
    });
}
