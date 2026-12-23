import { useState, useEffect } from "react";

import { socket } from "../../socket/socket";
import { useAuth } from "../../Context/useAuth";
import { Plus, Send } from "lucide-react";

export function MessageInput({ conversationId }) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("General");
  const [showCategories, setShowCategories] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [deadline, setDeadline] = useState("");
  const categories = ["General", "Decision", "Task", "Update"];

  const { user, isAuthenticated } = useAuth();
  const isAccountInactive = !isAuthenticated || user?.isDeleted;
  const handleSend = async () => {
    if (isAccountInactive || !content.trim() || sending) return;

    setSending(true);
    setError("");

    socket.emit("sendMessage", {
      conversationId,
      content: content.trim(),
      category,
      ...(category === "Task" && deadline
        ? { deadline: new Date(deadline).toISOString() }
        : {}),
    });

    setContent("");
    setCategory("General");
    setDeadline("");
  };

  useEffect(() => {
    const handleMessageError = (message) => {
      setError(message);
      setSending(false);
    };

    // listens for error from backend
    socket.on("messageError", handleMessageError);

    return () => {
      socket.off("messageError", handleMessageError);
    };
  }, []);
  useEffect(() => {
    const handleMessageSent = (message) => {
      if (
        message.sender.id === user.id &&
        message.conversationId === conversationId
      ) {
        setSending(false);
      }
    };

    socket.on("newMessage", handleMessageSent);

    return () => {
      socket.off("newMessage", handleMessageSent);
    };
  }, [conversationId, user.id]);
  return (
    <div className="message-input">
      <div className="message-category-selector">
        <button
          type="button"
          className="category-toggle-btn"
          aria-label="Choose message category"
          aria-expanded={showCategories}
          disabled={isAccountInactive}
          onClick={() => setShowCategories((prev) => !prev)}
        >
          <Plus size={17} aria-hidden="true" />
        </button>
        {showCategories && (
          <div className="category-dropdown">
            {categories.map((item) => (
              <button
                type="button"
                key={item}
                className={`category-option category-${item.toLowerCase()} ${
                  category === item ? "active" : ""
                }`}
                onClick={() => {
                  setCategory(item);
                  setShowCategories(false);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        )}
        <span className="selected-category" data-category={category.toLowerCase()}>{category}</span>
      </div>
      {category === "Task" && (
        <input
          type="datetime-local"
          aria-label="Task deadline"
          value={deadline}
          disabled={isAccountInactive}
          onChange={(e) => setDeadline(e.target.value)}
        />
      )}

      <div className="message-composer">
        <textarea
          aria-label="Message"
          placeholder="Type a message... "
          value={content}
          disabled={isAccountInactive}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />

        <button
          type="button"
          aria-label={sending ? "Sending message" : "Send message"}
          onClick={handleSend}
          disabled={!content.trim() || sending || isAccountInactive}
        >
          <Send size={15} aria-hidden="true" />
          <span>{sending ? "Sending..." : "Send"}</span>
        </button>
      </div>

      {error && <p className="message-error">{error}</p>}
    </div>
  );
}
