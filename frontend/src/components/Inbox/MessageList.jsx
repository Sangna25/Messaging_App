import { useEffect, useState } from "react";

import { getAllMessages } from "../../api/messages.api";
import { MessageItem } from "./MessageItem";
import { socket } from "../../socket/socket";
import { useAuth } from "../../Context/useAuth";

export function MessageList({ conversationId, selectedCategory }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setLoading(true);
        setError("");
        console.log(conversationId);
        const result = await getAllMessages(conversationId);
        setMessages(result.data || []);
      } catch (error) {
        setError(error.response?.data?.message || "Failed to load messages.");
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [conversationId]);
  // received message

  useEffect(() => {
    const handleReceiptUpdated = (receiptUpdate) => {
      setMessages((prevMessages) =>
        prevMessages.map((message) => {
          if (message.id !== receiptUpdate.messageId) {
            return message;
          }

          return {
            ...message,
            receipts: message.receipts.map((receipt) =>
              receipt.userId === receiptUpdate.userId
                ? {
                    ...receipt,
                    ...(receiptUpdate.status === "delivered" && {
                      deliveredAt: receiptUpdate.deliveredAt,
                    }),
                    ...(receiptUpdate.status === "read" && {
                      deliveredAt: receiptUpdate.deliveredAt,
                      readAt: receiptUpdate.readAt,
                    }),
                  }
                : receipt,
            ),
          };
        }),
      );
    };

    socket.on("receiptUpdated", handleReceiptUpdated);

    return () => {
      socket.off("receiptUpdated", handleReceiptUpdated);
    };
  }, []);

  useEffect(() => {
    console.log("Conversation opened:", conversationId);
    console.log("Socket connected on mount:", socket.connected);

    if (!conversationId || !socket.connected) return;

    socket.emit("joinConversation", conversationId);
    console.log("Joining conversation:", conversationId);

    return () => {
      socket.emit("leaveConversation", conversationId);
      console.log("Leaving conversation:", conversationId);
    };
  }, [conversationId]);

  useEffect(() => {
    const handleNewMessage = (message) => {
      console.log("NEW MESSAGE RECEIVED:", message);
      // Ignore messages from other conversations
      if (Number(message.conversationId) !== Number(conversationId)) {
        return;
      }

      // Add the received message to the UI
      setMessages((prevMessages) => [...prevMessages, message]);

      // Acknowledge only messages sent by someone else
      if (Number(message.senderId) !== Number(user.id)) {
        console.log("Emitting delivery acknowledgement:", message.id);
        socket.emit("messageDelivered", message.id);

        console.log("Emitting read acknowledgement:", message.id);
        socket.emit("messageRead", message.id);
      }
    };

    socket.on("newMessage", handleNewMessage);

    return () => {
      socket.off("newMessage", handleNewMessage);
    };
  }, [conversationId, user.id]);

  useEffect(() => {
    const handleMessageUpdated = (updatedMessage) => {
      console.log("MESSAGE UPDATED EVENT RECEIVED:", updatedMessage);
      if (Number(updatedMessage.conversationId) !== Number(conversationId)) {
        return;
      }

      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          message.id === updatedMessage.id ? updatedMessage : message,
        ),
      );
    };

    // listens and passes the payload to cb & so can use parameter in cb
    socket.on("messageUpdated", handleMessageUpdated);

    return () => {
      socket.off("messageUpdated", handleMessageUpdated);
    };
  }, [conversationId]);

  useEffect(() => {
    const handleMessageDeleted = (messageId) => {
      setMessages((prevMessages) =>
        prevMessages.filter(
          (message) => Number(message.id) !== Number(messageId),
        ),
      );
    };

    socket.on("messageDeleted", handleMessageDeleted);

    return () => {
      socket.off("messageDeleted", handleMessageDeleted);
    };
  }, []);

  // filter message according to category
  const filteredMessages = selectedCategory
    ? messages.filter((message) => message.category === selectedCategory)
    : messages;

  if (loading) return <p>Loading messages...</p>;
  if (error) return <p>{error}</p>;

  if (filteredMessages.length === 0) {
    return (
      <p>
        {selectedCategory
          ? `No ${selectedCategory} messages in this conversation.`
          : "No messages yet. Start the conversation!"}
      </p>
    );
  }
  return (
    <div className="message-list">
      {filteredMessages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          onDelete={(messageId) => {
            setMessages((prevMessages) =>
              prevMessages.filter((item) => item.id !== messageId),
            );
          }}
        />
      ))}
    </div>
  );
}
