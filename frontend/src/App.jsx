import { useEffect, useMemo, useState } from "react";
import {
  ImageOff,
  LogOut,
  Pencil,
  PlusSquare,
  Trash2,
  Users
} from "lucide-react";
import {
  deleteEmployee,
  loadEmployees,
  login,
  saveEmployee
} from "./api.js";

const emptyAccount = {
  accountType: "",
  contactNumber: "",
  country: "",
  email: "",
  firstName: "",
  lastName: "",
  photoData: "",
  username: ""
};

const countryOptions = [
  "Philippines",
  "Australia",
  "Japan",
  "Singapore",
  "United States"
];

const accountTypeOptions = ["System Administrator", "Team Member"];

const storedSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem("employee-session"));
  } catch {
    return null;
  }
};

const orderedOptions = (defaults, current) =>
  Array.from(new Set([...defaults, ...(current ? [current] : [])]));

function Login({ onLogin }) {
  const [credentials, setCredentials] = useState({
    password: "",
    username: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      onLogin(await login(credentials));
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="login-title">
          <Users aria-hidden="true" />
          <div>
            <p>Employee</p>
            <h1>Records Login</h1>
          </div>
        </div>

        <form onSubmit={submit}>
          <label>
            Username
            <input
              autoComplete="username"
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  username: event.target.value
                }))
              }
              required
              value={credentials.username}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
              required
              type="password"
              value={credentials.password}
            />
          </label>
          {error ? <p className="notice error">{error}</p> : null}
          <button className="primary wide" disabled={busy} type="submit">
            {busy ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="demo-login">Demo login: admin / Password123!</p>
      </section>
    </main>
  );
}

function PageTitle({ actions, noun, title }) {
  return (
    <header className="page-title">
      <h1>
        {noun}: <span>{title}</span>
      </h1>
      {actions}
    </header>
  );
}

function PhotoCell({ account }) {
  return account.photoData ? (
    <img
      alt={`${account.firstName} ${account.lastName}`}
      className="record-photo"
      src={account.photoData}
    />
  ) : (
    <span className="photo-empty">
      <ImageOff aria-hidden="true" />
      No image
      <br />
      available
    </span>
  );
}

function AccountForm({ account, onCancel, onSave }) {
  const [draft, setDraft] = useState(account);
  const [photoError, setPhotoError] = useState("");
  const update = (field, value) =>
    setDraft((current) => ({ ...current, [field]: value }));

  useEffect(() => {
    setDraft(account);
    setPhotoError("");
  }, [account]);

  const choosePhoto = (event) => {
    const [file] = event.target.files;

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose an image file.");
      return;
    }

    if (file.size > 1024 * 1024) {
      setPhotoError("Choose an image up to 1 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      update("photoData", String(reader.result || ""));
      setPhotoError("");
    };
    reader.readAsDataURL(file);
  };

  return (
    <main className="records-page">
      <PageTitle noun="Account" title={draft.id ? "Update Record" : "Add Record"} />

      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draft);
        }}
      >
        <div className="form-row">
          <label htmlFor="country">
            Country <b>*</b>
          </label>
          <select
            id="country"
            onChange={(event) => update("country", event.target.value)}
            required
            value={draft.country}
          >
            <option value="">---</option>
            {orderedOptions(countryOptions, draft.country).map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <label htmlFor="accountType">
            Account Type <b>*</b>
          </label>
          <select
            id="accountType"
            onChange={(event) => update("accountType", event.target.value)}
            required
            value={draft.accountType}
          >
            <option value="">---</option>
            {orderedOptions(accountTypeOptions, draft.accountType).map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <label htmlFor="username">
            Username <b>*</b>
          </label>
          <input
            id="username"
            onChange={(event) => update("username", event.target.value)}
            required
            value={draft.username}
          />
        </div>

        <div className="form-row">
          <label htmlFor="lastName">
            Last Name <b>*</b>
          </label>
          <input
            id="lastName"
            onChange={(event) => update("lastName", event.target.value)}
            required
            value={draft.lastName}
          />
        </div>

        <div className="form-row">
          <label htmlFor="firstName">
            First Name <b>*</b>
          </label>
          <input
            id="firstName"
            onChange={(event) => update("firstName", event.target.value)}
            required
            value={draft.firstName}
          />
        </div>

        <div className="form-row">
          <label htmlFor="email">
            Email Address <b>*</b>
          </label>
          <input
            id="email"
            onChange={(event) => update("email", event.target.value)}
            required
            type="email"
            value={draft.email}
          />
        </div>

        <div className="form-row">
          <label htmlFor="contactNumber">Contact Number</label>
          <input
            id="contactNumber"
            onChange={(event) => update("contactNumber", event.target.value)}
            value={draft.contactNumber}
          />
        </div>

        <div className="form-row photo-row">
          <label htmlFor="photo">Photo (optional)</label>
          <div>
            <input
              accept="image/*"
              id="photo"
              onChange={choosePhoto}
              type="file"
            />
            {photoError ? <p className="photo-note error">{photoError}</p> : null}
            {draft.photoData ? (
              <img alt="Uploaded account" className="photo-preview" src={draft.photoData} />
            ) : (
              <p className="photo-note">No Photo Uploaded</p>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button className="primary submit" type="submit">
            Submit
          </button>
          <button className="link-button" onClick={onCancel} type="button">
            Back to records
          </button>
        </div>
      </form>
    </main>
  );
}

function Records({ session, onLogout }) {
  const [accountTypes, setAccountTypes] = useState([]);
  const [countries, setCountries] = useState([]);
  const [editor, setEditor] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState({
    accountType: "All",
    country: "All",
    search: ""
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [pageSize, setPageSize] = useState("10");

  const refresh = async (nextFilters = filters) => {
    setLoading(true);

    try {
      const result = await loadEmployees(session.token, nextFilters);
      setAccountTypes(result.accountTypes);
      setCountries(result.countries);
      setEmployees(result.employees);
    } catch (caught) {
      setMessage(caught.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => refresh(filters), 180);
    return () => clearTimeout(timeout);
  }, [filters.accountType, filters.country, filters.search]);

  const knownCountries = useMemo(
    () =>
      orderedOptions(
        [...countryOptions, ...countries],
        filters.country === "All" ? "" : filters.country
      ),
    [countries, filters.country]
  );
  const knownAccountTypes = useMemo(
    () =>
      orderedOptions(
        [...accountTypeOptions, ...accountTypes],
        filters.accountType === "All" ? "" : filters.accountType
      ),
    [accountTypes, filters.accountType]
  );
  const visibleEmployees = employees.slice(0, Number(pageSize));

  const save = async (draft) => {
    setMessage("");

    try {
      await saveEmployee(session.token, draft);
      setEditor(null);
      setMessage(draft.id ? "Record updated." : "Record added.");
      await refresh();
    } catch (caught) {
      setMessage(caught.message);
    }
  };

  const remove = async (account) => {
    const fullName = `${account.firstName} ${account.lastName}`;

    if (!window.confirm(`Delete ${fullName}?`)) {
      return;
    }

    try {
      await deleteEmployee(session.token, account.id);
      setMessage("Record deleted.");
      await refresh();
    } catch (caught) {
      setMessage(caught.message);
    }
  };

  if (editor) {
    return (
      <AccountForm
        account={editor}
        onCancel={() => setEditor(null)}
        onSave={save}
      />
    );
  }

  return (
    <main className="records-page">
      <PageTitle
        actions={
          <div className="session-bar">
            <span>Username: {session.user.username}</span>
            <button onClick={onLogout} title="Logout" type="button">
              <LogOut aria-hidden="true" />
            </button>
          </div>
        }
        noun="Employee"
        title="Records"
      />

      <div className="add-bar">
        <button className="primary add" onClick={() => setEditor(emptyAccount)} type="button">
          <PlusSquare aria-hidden="true" />
          Add Employee
        </button>
      </div>

      <section className="records-panel">
        <div className="table-controls">
          <label className="show-control">
            Show
            <select onChange={(event) => setPageSize(event.target.value)} value={pageSize}>
              <option>10</option>
              <option>25</option>
              <option>50</option>
            </select>
            entries
          </label>

          <label className="search-control">
            Search:
            <input
              onChange={(event) =>
                setFilters((current) => ({ ...current, search: event.target.value }))
              }
              value={filters.search}
            />
          </label>
        </div>

        <div className="filter-controls">
          <label>
            Country
            <select
              onChange={(event) =>
                setFilters((current) => ({ ...current, country: event.target.value }))
              }
              value={filters.country}
            >
              <option>All</option>
              {knownCountries.map((country) => (
                <option key={country}>{country}</option>
              ))}
            </select>
          </label>
          <label>
            Account Type
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  accountType: event.target.value
                }))
              }
              value={filters.accountType}
            >
              <option>All</option>
              {knownAccountTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
        </div>

        {message ? <p className="notice">{message}</p> : null}

        <div className="record-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Username</th>
                <th>Country</th>
                <th>Email</th>
                <th>Account Type</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleEmployees.map((account) => (
                <tr key={account.id}>
                  <td>
                    <PhotoCell account={account} />
                  </td>
                  <td>
                    {account.firstName} {account.lastName}
                  </td>
                  <td>{account.username}</td>
                  <td>{account.country}</td>
                  <td>{account.email}</td>
                  <td>{account.accountType}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit"
                        onClick={() => setEditor(account)}
                        title="Edit record"
                        type="button"
                      >
                        <Pencil aria-hidden="true" />
                      </button>
                      <button
                        className="delete"
                        onClick={() => remove(account)}
                        title="Delete record"
                        type="button"
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visibleEmployees.length ? (
            <p className="empty-table">
              {loading ? "Loading records..." : "No matching records found."}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState(storedSession);

  const handleLogin = (nextSession) => {
    sessionStorage.setItem("employee-session", JSON.stringify(nextSession));
    setSession(nextSession);
  };

  const logout = () => {
    sessionStorage.removeItem("employee-session");
    setSession(null);
  };

  return session ? (
    <Records onLogout={logout} session={session} />
  ) : (
    <Login onLogin={handleLogin} />
  );
}
