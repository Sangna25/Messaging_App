import { useEffect, useState } from "react";
import { Inbox, Send, UserRoundPlus } from "lucide-react";
import {
  acceptRequest,
  cancelRequest,
  getReceivedRequests,
  getSentRequests,
  rejectRequest,
} from "../../api/user.api";
import { UserSearch } from "../../components/UserSearch";
import { socket } from "../../socket/socket";
import "./Connections.css";

export function Connections() {
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleAccept = async (requestId) => {
    try {
      await acceptRequest(requestId);

      setReceivedRequests((prev) =>
        prev.filter((request) => request.id !== requestId),
      );
    } catch (error) {
      console.error("Failed to accept request:", error);
    }
  };

  const handleReject = async (requestId) => {
    try {
      await rejectRequest(requestId);

      setReceivedRequests((prev) =>
        prev.filter((request) => request.id !== requestId),
      );
    } catch (error) {
      console.error("Failed to reject request:", error);
    }
  };

  const handleCancel = async (requestId) => {
    try {
      await cancelRequest(requestId);

      setSentRequests((prev) =>
        prev.filter((request) => request.id !== requestId),
      );
    } catch (error) {
      console.error("Failed to cancel request:", error);
    }
  };
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const [received, sent] = await Promise.all([
          getReceivedRequests(),
          getSentRequests(),
        ]);
        console.log(received.data.requests);
        console.log(sent.data.requests);

        setReceivedRequests(received.data.requests);
        setSentRequests(sent.data.requests);
      } catch (error) {
        console.error("Failed to fetch connection requests:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  // real time connections
  useEffect(() => {
    const handleNewRequest = (request) => {
      console.log("Received new request:", request);
      setReceivedRequests((prev) => [request, ...prev]);
    };

    socket.on("newConnectionRequest", handleNewRequest);

    return () => {
      socket.off("newConnectionRequest", handleNewRequest);
    };
  }, []);
  if (loading) return <p className="connections-loading" role="status">Loading connections...</p>;
  return (
    <div className="connections-container">
      <header className="connections-heading">
        <h1>Connections</h1>
        <p>Good conversations begin with a connection.</p>
        <svg className="connections-flourish" viewBox="0 0 1000 40" aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            <path
              className="connection-thread"
              pathLength="1"
              stroke="#76546E"
              d="M3 23 C69 5 123 9 194 20 S361 39 456 18 S632 7 727 23 S904 28 997 12"
            />
            <path
              className="connection-thread"
              pathLength="1"
              stroke="#8A9B70"
              d="M3 15 C83 29 131 33 194 20 S357 6 456 18 S623 39 727 23 S868 6 997 28"
            />
          </g>
          <circle cx="194" cy="20" r="3.5" fill="#76546E" />
          <circle cx="456" cy="18" r="3" fill="#8A9B70" />
          <circle cx="727" cy="23" r="4" fill="#76546E" />
        </svg>
      </header>

      <section className="connection-card search-container">
        <div className="connection-search-heading">
          <span className="connection-icon"><UserRoundPlus size={23} aria-hidden="true" /></span>
          <div>
            <h2>Find your people</h2>
            <p>Search by username to start connecting.</p>
          </div>
        </div>
        <UserSearch />
      </section>

      <div className="all-connections-container">
        <section className="connection-card request-card">
          <h2>
            <Inbox size={19} aria-hidden="true" />
            Received Requests
            <span className="request-count">{receivedRequests.length}</span>
          </h2>

          {receivedRequests.length === 0 ? (
            <div className="connections-empty">
              <span className="connection-icon"><Inbox size={21} aria-hidden="true" /></span>
              <h3>No requests yet</h3>
              <p>New connection requests will appear here.</p>
            </div>
          ) : (
            receivedRequests.map((request) => (
              <div className="connection-row" key={request.id}>
                <img
                  className="connection-avatar"
                  src={request.sender.photoUrl || "/connection-avatar.svg"}
                  alt=""
                />
                <div className="connection-person">
                  <h3>{request.sender.firstName} {request.sender.lastName}</h3>
                  <p>@{request.sender.username}</p>
                  <p className="request-status">{request.status}</p>
                </div>
                <div className="request-actions">
                  <button className="request-accept" onClick={() => handleAccept(request.id)}>Accept</button>
                  <button onClick={() => handleReject(request.id)}>Decline</button>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="connection-card request-card">
          <h2>
            <Send size={19} aria-hidden="true" />
            Sent Requests
            <span className="request-count">{sentRequests.length}</span>
          </h2>

          {sentRequests.length === 0 ? (
            <div className="connections-empty">
              <span className="connection-icon"><Send size={21} aria-hidden="true" /></span>
              <h3>No pending requests</h3>
              <p>Requests you send will appear here.</p>
            </div>
          ) : (
            sentRequests.map((request) => (
              <div className="connection-row" key={request.id}>
                <img
                  className="connection-avatar sent-request-avatar"
                  src={request.receiver.photoUrl || "/connection-avatar.svg"}
                  alt=""
                />
                <div className="connection-person">
                  <h3>{request.receiver.firstName} {request.receiver.lastName}</h3>
                  <p>@{request.receiver.username}</p>
                  <p className="request-status">{request.status}</p>
                </div>
                <div className="request-actions">
                  <button className="request-cancel" onClick={() => handleCancel(request.id)}>
                    Cancel
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
