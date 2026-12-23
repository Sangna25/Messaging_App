import { ArrowLeft, Info } from "lucide-react";

export function ChatHeader({ conversation, onGroupInfoClick, onBack }) {
  const isGroup = conversation.type === "Group";

  const otherMember = !isGroup
    ? conversation.members.find(
        (member) => member.userId !== conversation.members[0]?.userId,
      )
    : null;

  const name = isGroup
    ? conversation.name
    : otherMember
      ? `${otherMember.user.firstName} ${otherMember.user.lastName}`
      : "Private conversation";

  const photoUrl = isGroup ? conversation.photoUrl : otherMember?.user.photoUrl;

  return (
    <div className="chat-header">
      <button className="chat-back-button" type="button" onClick={onBack} aria-label="Back to conversations">
        <ArrowLeft size={20} aria-hidden="true" />
      </button>
      <div
        className={isGroup ? "chat-header-info clickable" : "chat-header-info"}
        onClick={isGroup ? onGroupInfoClick : undefined}
        role={isGroup ? "button" : undefined}
        tabIndex={isGroup ? 0 : undefined}
        onKeyDown={isGroup ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onGroupInfoClick(); } } : undefined}
        aria-label={isGroup ? `Group details for ${name}` : undefined}
      >
        <div className="chat-header-avatar">
          {photoUrl ? (
            <img src={photoUrl} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />
          ) : null}
          <span aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        </div>

        <div className="chat-header-details">
          <h3>{name}</h3>
          {isGroup && <p>{conversation.members.length} {conversation.members.length === 1 ? "member" : "members"}</p>}
        </div>
      </div>
      {isGroup && <button className="chat-info-button" type="button" onClick={onGroupInfoClick} aria-label="Open group details"><Info size={18} /></button>}
    </div>
  );
}
