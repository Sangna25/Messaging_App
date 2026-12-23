import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Search, UserRoundSearch } from "lucide-react";
import { searchUsers } from "../api/user.api";

export function UserSearch() {
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500); // 500ms
    // Updates the debounced query only after the user stops typing for 500ms, cancelling the previous timer whenever the query changes.
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setUsers([]);
      return;
    }
    const fetchUsers = async () => {
      try {
        setLoading(true);

        const result = await searchUsers(debouncedQuery);
        setUsers(Array.isArray(result) ? result : result.users || []);
      } catch (error) {
        console.error("Failed to search users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [debouncedQuery]);
  return (
    <div className="user-search-container">
      <label className="connection-search-field">
        <Search size={18} aria-hidden="true" />
        <input
          type="text"
          aria-label="Search by username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username..."
        />
      </label>

      {loading && <p className="connection-search-status" role="status">Searching...</p>}

      {!loading && debouncedQuery.trim() && users.length === 0 && (
        <div className="connections-empty" role="status">
          <span className="connection-icon"><UserRoundSearch size={21} aria-hidden="true" /></span>
          <h3>No users found</h3>
          <p>Check the spelling or try another username.</p>
        </div>
      )}

      {!loading &&
        users.map((user) => {
          return (
            <button
              type="button"
              className="connection-row search-user-result"
              key={user.id}
              onClick={() => navigate(`/users/${user.id}`)}
            >
              <img
                className="connection-avatar"
                src={user.photoUrl || "/connection-avatar.svg"}
                alt=""
              />
              <span className="connection-person">
                <strong>{user.firstName} {user.lastName}</strong>
                <span>@{user.username}</span>
              </span>
              <span className="connection-profile-link">
                View profile <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </button>
          );
        })}
    </div>
  );
}
