import { useEffect, useState } from "react";
import { ArrowLeft, Check, Clock3, UserRoundPlus } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../../Context/useAuth";
import {
  getUserProfile,
  getConnectionStatus,
  sendConnectionRequest,
} from "../../api/user.api";
import "./UserProfile.css";

export function UserProfile() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestMessage, setRequestMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [connectionRequest, setConnectionRequest] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setUser(null);
      setConnectionRequest(null);
      setRequestMessage("");

      try {
        const [result, request] = await Promise.all([
          getUserProfile(id),
          getConnectionStatus(id),
        ]);

        setUser(result.data.user);
        setConnectionRequest(request);
      } catch (error) {
        console.error("Failed to fetch user:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  const handleConnection = async () => {
    try {
      setSending(true);
      setRequestMessage("");

      await sendConnectionRequest(id);

      setConnectionRequest({
        senderId: currentUser.id,
        receiverId: Number(id),
        status: "Pending",
      });

      setRequestMessage("Connection request sent!");
    } catch (error) {
      setRequestMessage(
        error.response?.data?.message || "Failed to send request.",
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) return <p className="profile-notice" role="status">Loading profile...</p>;

  if (!user) return <p className="profile-notice profile-unavailable" role="alert">User not found.</p>;

  const isSender =
    Number(connectionRequest?.senderId) === Number(currentUser?.id);

  return (
    <div className="user-profile-container">
      <Link className="profile-back-link" to="/connections">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Connections
      </Link>
      <article className="user-profile-card" aria-labelledby="profile-name">
        <div className="profile-cover">
          <svg viewBox="0 0 464 124" aria-hidden="true">
            <g fill="none" strokeWidth="1.6" strokeLinecap="round">
              <path stroke="#76546E" d="M-5 76 C48 32 96 104 172 70 S283 37 333 70 S397 106 413 74 C427 46 388 44 391 69 S442 89 470 57" />
              <path stroke="#8A9B70" d="M-5 92 C49 101 88 37 147 58 S254 115 333 70 S404 36 470 78" />
            </g>
            <circle cx="333" cy="70" r="3.5" fill="#76546E" />
          </svg>
        </div>

        <div className="profile-identity">
          <img
            className="user-profile-avatar"
            src={user.photoUrl || "/connection-avatar.svg"}
            alt=""
          />
          <h1 id="profile-name">{user.firstName} {user.lastName}</h1>
          <p>@{user.username}</p>
        </div>

        <section className="profile-about">
          <h2>About</h2>
          <p>{user.bio || "No bio added yet."}</p>
        </section>

        <div className="profile-connection">
          {!connectionRequest && (
            <button onClick={handleConnection} disabled={sending}>
              <UserRoundPlus size={18} aria-hidden="true" />
              {sending ? "Sending..." : "Send Request"}
            </button>
          )}

          {connectionRequest?.status === "Pending" && (
            <button className="profile-pending" disabled>
              <Clock3 size={17} aria-hidden="true" />
              {isSender ? "Request Sent" : "Request Received"}
            </button>
          )}

          {connectionRequest?.status === "Accepted" && (
            <button className="profile-connected" disabled>
              <Check size={18} aria-hidden="true" /> Connected
            </button>
          )}

          {connectionRequest?.status === "Rejected" && (
            <button onClick={handleConnection} disabled={sending}>
              <UserRoundPlus size={18} aria-hidden="true" />
              {sending ? "Sending..." : "Send Request"}
            </button>
          )}
          {requestMessage && <p role="status">{requestMessage}</p>}
        </div>
      </article>
    </div>
  );
}
