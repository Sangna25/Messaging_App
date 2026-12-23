import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../Context/useAuth";
import {
  createGroupConversation,
  getAllConversations,
  joinGroup,
  leaveGroup,
  transferAdmin,
  updateGroup,
  deleteGroup,
  getConversationsByCategory,
} from "../../api/conversation.api";
import { ChatWindow } from "../../components/Inbox/ChatWindow";
import { socket } from "../../socket/socket";
import { KeyRound, Plus, Search, UserRoundPlus } from "lucide-react";

const inboxFilters = [null, "General", "Decision", "Task", "Update"];

export function Inbox() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // create group
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupPhoto, setSelectedGroupPhoto] = useState(null);
  const [createdInviteCode, setCreatedInviteCode] = useState("");
  // join group
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [showGroupMenu, setShowGroupMenu] = useState(false);

  // searcch query
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = selectedCategory
        ? await getConversationsByCategory(selectedCategory)
        : await getAllConversations();
      console.log("Full API Res", data);
      const fetchConversations = data.conversations || [];
      setConversations(fetchConversations);
      // selected conversation in sync with the filtered result.
      setSelectedConversation((prev) =>
        prev
          ? fetchConversations.find((item) => item.id === prev.id) || null
          : null,
      );
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setError(
        error.response?.data?.message || "Failed to load conversations.",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    const refreshInbox = async () => {
      try {
        const data = selectedCategory
          ? await getConversationsByCategory(selectedCategory)
          : await getAllConversations();

        const updatedConversations = data.conversations || [];

        setConversations(updatedConversations);

        setSelectedConversation((prev) =>
          prev
            ? updatedConversations.find((item) => item.id === prev.id) || null
            : null,
        );
      } catch (error) {
        console.error("Failed to update inbox:", error);
      }
    };

    const handleNewMessage = () => {
      refreshInbox();
    };

    const handleMessageAvailable = ({ messageId }) => {
      socket.emit("messageDelivered", messageId);
      refreshInbox();
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messageAvailable", handleMessageAvailable);
    socket.on("inboxConversationUpdated", refreshInbox);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messageAvailable", handleMessageAvailable);
      socket.off("inboxConversationUpdated", refreshInbox);
    };
  }, [selectedCategory]);
  // create group

  const handleCreateGroup = () => {
    setShowCreateGroup(true);
  };

  const handleGroupSubmit = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      formData.append("name", groupName);

      if (selectedGroupPhoto) {
        formData.append("photo", selectedGroupPhoto);
      }
      const data = await createGroupConversation(formData);

      setCreatedInviteCode(data.inviteCode);
      setGroupName("");
      setSelectedGroupPhoto(null);
      await fetchConversations();
    } catch (error) {
      console.error("Group creation failed:", error);
      setError(error.response?.data?.message || "Failed to create group.");
    }
  };

  // join group
  const handleJoinGroup = () => {
    setShowJoinGroup(true);
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    try {
      await joinGroup({
        inviteCode: inviteCode.trim(),
      });
      setInviteCode("");
      setShowJoinGroup(false);

      await fetchConversations();
    } catch (error) {
      console.error("Error joining group:", error);
      setError(error.response?.data?.message || "Failed to join group.");
    }
  };

  // converrsation in inbox
  const getConversationDetails = (conversation) => {
    if (conversation.type === "Group") {
      return {
        name: conversation.name || "Unnamed group",
        photoUrl: conversation.photoUrl,
      };
    }

    const otherMember = conversation.members.find(
      (member) => member.userId !== user.id,
    );

    return {
      name: otherMember
        ? `${otherMember.user.firstName} ${otherMember.user.lastName}`
        : "Unknown user",
      photoUrl: otherMember?.user.photoUrl,
    };
  };

  // grp phtot change
  const handleGroupPhotoChange = async (conversationId, file) => {
    try {
      const formData = new FormData();
      formData.append("photo", file);

      const response = await updateGroup(conversationId, formData);
      const updatedGroup = response.group;

      // Update conversations list
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, ...updatedGroup }
            : conversation,
        ),
      );

      // Update selected conversation
      setSelectedConversation((prev) =>
        prev?.id === conversationId ? { ...prev, ...updatedGroup } : prev,
      );
    } catch (error) {
      console.error("Group photo upload failed:", error);
      setError(
        error.response?.data?.message || "Unable to update group photo.",
      );
    }
  };
  // edit name
  const handleGroupNameChange = async (conversationId, groupName) => {
    try {
      const response = await updateGroup(conversationId, {
        groupName,
      });

      const updatedGroup = response.group;
      // list grp name updated
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, ...updatedGroup }
            : conversation,
        ),
      );
      // individual updated
      setSelectedConversation((prev) =>
        prev?.id === conversationId ? { ...prev, ...updatedGroup } : prev,
      );
    } catch (error) {
      console.error("Group name update failed:", error);
      throw error;
    }
  };
  // handle transfer admin
  const handleTransferAdmin = async (conversationId, newAdminId) => {
    try {
      await transferAdmin(conversationId, { newAdminId });
      const updateMembers = (conversation) => ({
        ...conversation,
        members: conversation.members.map((member) => ({
          ...member,
          isAdmin: member.userId === newAdminId,
        })),
      });
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? updateMembers(conversation)
            : conversation,
        ),
      );
      setSelectedConversation((prev) =>
        prev?.id === conversationId ? updateMembers(prev) : prev,
      );
    } catch (error) {
      console.error("Admin transfer failed:", error);
      throw error;
    }
  };
  // leave for members
  const handleLeaveGroup = async (conversationId) => {
    try {
      await leaveGroup(conversationId);
      setConversations((prev) =>
        prev.filter((conversation) => conversation.id !== conversationId),
      );

      setSelectedConversation((prev) =>
        prev?.id === conversationId ? null : prev,
      );
    } catch (error) {
      console.error("Failed to delete group:", error);
      throw error;
    }
  };
  // delete Group
  const handleDeleteGroup = async (conversationId) => {
    try {
      await deleteGroup(conversationId);
      setConversations((prev) =>
        prev.filter((conversation) => conversation.id !== conversationId),
      );

      setSelectedConversation((prev) =>
        prev?.id === conversationId ? null : prev,
      );
    } catch (error) {
      console.error("Failed to delete group:", error);
      throw error;
    }
  };

  // Sort unread conversations first, then by latest activity
  const sortedConversations = [...conversations].sort((a, b) => {
    const aUnread = a.unreadCount > 0;
    const bUnread = b.unreadCount > 0;

    if (aUnread !== bUnread) {
      return aUnread ? -1 : 1;
    }

    const aTime = new Date(a.messages?.[0]?.createdAt || a.createdAt).getTime();

    const bTime = new Date(b.messages?.[0]?.createdAt || b.createdAt).getTime();

    return bTime - aTime;
  });

  // Filter sorted conversations for search
  const filteredConversations = sortedConversations.filter((conversation) => {
    const { name } = getConversationDetails(conversation);
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });
  return (
    <div className="inbox-container">
      <aside className="inbox-sidebar">
        <div className="inbox-header">
          <div className="inbox-brand">
            weave.
            <svg className="weave-flourish" viewBox="-180 68 420 42" aria-hidden="true">
              <g fill="none" strokeLinecap="round" strokeWidth="2.2">
                <path className="weave-strand weave-strand-plum" pathLength="1" d="M-178 90 C-112 76 -50 101 44 88 C91 81 126 99 165 89 C189 83 197 73 187 72 C168 71 174 104 204 94 Q221 88 238 93" stroke="#76546E" />
                <path className="weave-strand weave-strand-olive" pathLength="1" d="M-178 99 C-94 104 -42 81 60 97 C109 106 150 78 178 88 C193 98 199 105 220 99 Q229 96 238 98" stroke="#8A9B70" />
              </g>
            </svg>
          </div>
          <div className="inbox-heading-row">
            <h2>Inbox</h2>
            <div className="inbox-actions">
              <button
                type="button"
                className="group-create-trigger"
                aria-label="Create or join a group"
                aria-expanded={showGroupMenu}
                onClick={() => setShowGroupMenu((visible) => !visible)}
              >
                <Plus size={22} aria-hidden="true" />
              </button>
              {showGroupMenu && (
                <div className="group-actions-menu">
                  <button type="button" onClick={() => { setShowGroupMenu(false); handleCreateGroup(); }}>
                    <UserRoundPlus size={16} aria-hidden="true" /> Create a group
                  </button>
                  <button type="button" onClick={() => { setShowGroupMenu(false); handleJoinGroup(); }}>
                    <KeyRound size={16} aria-hidden="true" /> Join with invite code
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="inbox-actions inbox-dialog-host">
            {showCreateGroup && (
              <form className="create-group-form" onSubmit={handleGroupSubmit}>
                <h3>Create a Group</h3>

                <label htmlFor="create-group-name">Group name</label>
                <input
                  id="create-group-name"
                  type="text"
                  placeholder="Enter group name"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />

                <label htmlFor="create-group-photo">Group photo</label>
                <input
                  id="create-group-photo"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) =>
                    setSelectedGroupPhoto(e.target.files[0] || null)
                  }
                />

                <button type="submit">Create</button>

                {createdInviteCode && (
                  <div className="invite-code-container">
                    <h3>Group created successfully!</h3>

                    <p>Share this invite code with people you want to add:</p>

                    <div>
                      <span>{createdInviteCode}</span>

                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard.writeText(createdInviteCode)
                        }
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateGroup(false);
                    setCreatedInviteCode("");
                    setSelectedGroupPhoto(null);
                  }}
                >
                  Cancel
                </button>
              </form>
            )}

            {showJoinGroup && (
              <form className="join-group-form" onSubmit={handleJoinSubmit}>
                <h3>Join a Group</h3>

                <label htmlFor="join-group-code">Invite code</label>
                <input
                  id="join-group-code"
                  type="text"
                  placeholder="Enter invite code"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  required
                />

                <button type="submit">Join Group</button>

                <button type="button" onClick={() => setShowJoinGroup(false)}>
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="inbox-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Search conversations"
            type="text"
            placeholder="Search conversations"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* category filter */}
        <div className="category-filters" role="group" aria-label="Filter conversations by message category">
          <div className="category-tab-track" style={{ "--tab-count": inboxFilters.length }}>
            <span
              className="category-indicator"
              aria-hidden="true"
              style={{
                transform: `translateX(${inboxFilters.indexOf(selectedCategory) * 100}%)`,
              }}
            />
            {inboxFilters.map((category) => (
              <button
                key={category ?? "All"}
                type="button"
                className={`category-filter-tab ${selectedCategory === category ? "active" : ""}`}
                aria-pressed={selectedCategory === category}
                onClick={() => {
                  console.log("Clicked category:", category);
                  console.log("Previous category:", selectedCategory);
                  setSelectedCategory((prev) =>
                    prev === category ? null : category,
                  );
                }}
              >
                {category ?? "All"}
              </button>
            ))}
          </div>
        </div>

        {/* chats loading  */}
        {loading ? (
          <p className="inbox-message">Loading chats...</p>
        ) : error ? (
          <p className="inbox-message">{error}</p>
        ) : conversations.length === 0 ? (
          <p className="inbox-message">No conversations yet.</p>
        ) : filteredConversations.length === 0 ? (
          <p className="inbox-message">
            {searchQuery
              ? "No matching conversations."
              : "No conversations yet."}
          </p>
        ) : (
          <div className="conversation-list">
            {filteredConversations.map((conversation) => {
              const details = getConversationDetails(conversation);
              const latestMessage = conversation.messages?.[0];

              return (
                <div
                  key={conversation.id}
                  className={`conversation-item ${
                    selectedConversation?.id === conversation.id
                      ? "selected"
                      : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-current={selectedConversation?.id === conversation.id ? "true" : undefined}
                  onClick={() => {
                    setSelectedConversation(conversation);

                    setConversations((prev) =>
                      prev.map((item) =>
                        item.id === conversation.id
                          ? { ...item, unreadCount: 0 }
                          : item,
                      ),
                    );
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  }}
                >
                  <div className="conversation-avatar">
                    {details.photoUrl ? (
                      <img src={details.photoUrl} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                    ) : null}
                    <span aria-hidden="true">{details.name.charAt(0).toUpperCase()}</span>
                  </div>

                  <div className="conversation-details">
                    <div className="conversation-title-row">
                      <h3>{details.name}</h3>
                      {latestMessage?.createdAt && (
                        <time dateTime={latestMessage.createdAt}>
                          {new Date(latestMessage.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      )}

                      {conversation.unreadCount > 0 && (
                        <span className="unread-badge">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>

                    <p>{latestMessage?.content || "No messages yet"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>

      <main className="chat-placeholder">
        {selectedConversation ? (
          <ChatWindow
            conversation={selectedConversation}
            onGroupPhotoChange={handleGroupPhotoChange}
            onGroupNameChange={handleGroupNameChange}
            onTransferAdmin={handleTransferAdmin}
            onLeaveGroup={handleLeaveGroup}
            onDeleteGroup={handleDeleteGroup}
            selectedCategory={selectedCategory}
            onBack={() => setSelectedConversation(null)}
          />
        ) : (
          <>
            <svg className="inbox-empty-illustration" viewBox="0 26 260 142" role="img" aria-labelledby="empty-illustration-title">
              <title id="empty-illustration-title">Conversations become tasks</title>
              <g className="illustration-back-bubble"><path d="M48 40h78a18 18 0 0 1 18 18v28a18 18 0 0 1-18 18H82l-22 17v-17h-12a18 18 0 0 1-18-18V58a18 18 0 0 1 18-18Z"/><path d="M59 66h51M59 80h36"/></g>
              <g className="illustration-front-bubble"><path d="M128 75h78a18 18 0 0 1 18 18v28a18 18 0 0 1-18 18h-44l-22 17v-17h-12a18 18 0 0 1-18-18V93a18 18 0 0 1 18-18Z"/><path d="m145 108 8 8 16-18"/><path d="M177 105h31M177 118h23"/></g>
              <circle className="illustration-dot" cx="202" cy="45" r="4"/><circle className="illustration-dot small" cx="216" cy="57" r="2.5"/>
            </svg>
            <h2>Good things start with a conversation.</h2>
            <p>Select a conversation to continue where you left off.</p>
          </>
        )}
      </main>
    </div>
  );
}
