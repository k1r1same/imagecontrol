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

  try {
    const data: any = await res.clone().json();
    const message = data.message;
    if (message) throw message;
  } catch (e) {
    if (typeof e === "string") throw e;
  }
}

// Helper code to make a get request. Default parameter of empty JSON Object for params.
// Returns a Promise to a JSON Object.
export function get(endpoint:string, params: Record<string, any> = {}) {
  const fullPath = endpoint + "?" + formatParams(params);
  return fetch(fullPath)
    .then(convertToJSON)
    .catch((error) => {
      // give a useful error message
      throw `GET request to ${fullPath} failed with error:\n${error}`;
    });
}

// Helper code to make a post request. Default parameter of empty JSON Object for params.
// Returns a Promise to a JSON Object.
export function post(endpoint:string, params: Record<string, any> = {}) {
  return fetch(endpoint, {
    method: "post",
    headers: { "Content-type": "application/json" },
    body: JSON.stringify(params),
  })
    .then(convertToJSON) // convert result to JSON object
    .catch((error) => {
      // give a useful error message
      throw error;
    });
}
