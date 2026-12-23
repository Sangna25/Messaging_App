import { useState, useEffect } from "react";

import { useAuth } from "../../Context/useAuth";
import { socket } from "../../socket/socket";
import { Check, CheckCheck, Pencil, Trash2 } from "lucide-react";

export function MessageItem({ message, onDelete }) {
  const { user } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const [content, setContent] = useState(message.content);
  const [category, setCategory] = useState(message.category);
  const [error, setError] = useState("");

  const isOwnMessage = message.sender.id === user.id;
  const receipts = message.receipts || [];

  const allDelivered =
    receipts.length > 0 &&
    receipts.every((receipt) => receipt.deliveredAt !== null);

  const allRead =
    receipts.length > 0 && receipts.every((receipt) => receipt.readAt !== null);

  const categories = ["General", "Decision", "Task", "Update"];
  const handleEdit = async () => {
    try {
      setError("");

      socket.emit("editMessage", {
        messageId: message.id,
        content,
        category,
      });

      setIsEditing(false);
      setShowOptions(false);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to edit message.");
    }
  };
  useEffect(() => {
    setContent(message.content);
    setCategory(message.category);
  }, [message.content, message.category]);

  const handleDelete = async () => {
    setError("");

    console.log("Deleting message:", message.id);
    console.log("Socket connected:", socket.connected);

    socket.emit("deleteMessage", message.id);
  };

  return (
    <div
      className={`message-item ${
        isOwnMessage ? "own-message" : "other-message"
      }`}
      onClick={() => {
        if (isOwnMessage && !isEditing) {
          setShowOptions((prev) => !prev);
        }
      }}
    >
      {isOwnMessage && showOptions && !isEditing && (
        <div className="message-options" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              setIsEditing(true);
              setShowOptions(false);
            }}
          >
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>

          <button type="button" onClick={handleDelete}>
            <Trash2 size={14} aria-hidden="true" /> Delete
          </button>
        </div>
      )}
      {!isOwnMessage && (
        <p className="message-sender">
          {message.sender.firstName} {message.sender.lastName}
        </p>
      )}
      {/* Edit mode */}
      {isEditing ? (
        <div className="message-edit-form" onClick={(e) => e.stopPropagation()}>
          <textarea
            aria-label="Edit message"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />

          <select
            aria-label="Message category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <button type="button" onClick={handleEdit}>
            Save
          </button>

          <button
            type="button"
            onClick={() => {
              setContent(message.content);
              setCategory(message.category);
              setIsEditing(false);
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <div className="message-content">
            <p>{message.content}</p>
          </div>

          <div className={`message-category category-${message.category.toLowerCase()}`}>
            <span>{message.category}</span>
          </div>
        </>
      )}

      {error && <p className="message-error">{error}</p>}

      <span className="message-time">
        {new Date(message.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}

        {message.editedAt && <span className="edited-label">Edited</span>}
      </span>

      {isOwnMessage && (
        <span
          className={`message-delivery ${allRead ? "read" : ""}`}
          title={
            allRead
              ? "Read by all recipients"
              : allDelivered
                ? "Delivered to all recipients"
                : "Sent"
          }
        >
          {allRead || allDelivered ? <CheckCheck size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
        </span>
      )}
    </div>
  );
}


