const request = async (path, { token, ...options } = {}) => {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.message || "Request failed.");
  }

  return body;
};

export const login = (credentials) =>
  request("/api/login", {
    body: JSON.stringify(credentials),
    method: "POST"
  });

export const loadEmployees = (token, filters) => {
  const query = new URLSearchParams(filters);
  return request(`/api/employees?${query}`, { token });
};

export const saveEmployee = (token, employee) =>
  request(employee.id ? `/api/employees/${employee.id}` : "/api/employees", {
    body: JSON.stringify(employee),
    method: employee.id ? "PUT" : "POST",
    token
  });

export const deleteEmployee = (token, id) =>
  request(`/api/employees/${id}`, {
    method: "DELETE",
    token
  });
