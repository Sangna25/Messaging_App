import { useState } from "react";

import { GroupInfo } from "../GroupInfo";
import { ChatHeader } from "./ChatHeader";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";
import { useAuth } from "../../Context/useAuth";

export function ChatWindow({
  conversation,
  onGroupPhotoChange,
  onGroupNameChange,
  onTransferAdmin,
  onDeleteGroup,
  onLeaveGroup,
  selectedCategory,
  onBack,
}) {
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const hasDeletedMember =
    conversation.type === "Private" &&
    conversation.members.some((member) => member.user.isDeleted);
  const { user } = useAuth();
  const currentMember = conversation.members.find(
    (member) => member.userId === user.id,
  );
  // if isAdmin null or undefined use false
  const isAdmin = currentMember?.isAdmin ?? false;
  return (
    <div className="chat-window">
      <ChatHeader
        conversation={conversation}
        onGroupInfoClick={() => setShowGroupInfo(true)}
        onBack={onBack}
      />
      <MessageList
        conversationId={conversation.id}
        selectedCategory={selectedCategory}
      />

      {hasDeletedMember ? (
        <p>
          This account has been deleted. You can still view your previous
          messages.
        </p>
      ) : (
        <MessageInput conversationId={conversation.id} />
      )}

      {showGroupInfo && conversation.type === "Group" && (
        <GroupInfo
          conversation={conversation}
          onClose={() => setShowGroupInfo(false)}
          onPhotoChange={(file) => onGroupPhotoChange(conversation.id, file)}
          isAdmin={isAdmin}
          onNameChange={onGroupNameChange}
          onTransferAdmin={onTransferAdmin}
          onDeleteGroup={onDeleteGroup}
          onLeaveGroup={onLeaveGroup}
        />
      )}
    </div>
  );
}
