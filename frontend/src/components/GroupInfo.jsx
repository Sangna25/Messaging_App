import { useState } from "react";
import { Camera, Check, LogOut, Pencil, ShieldCheck, Trash2, UserRoundPlus, X } from "lucide-react";

export function GroupInfo({
  conversation,
  onClose,
  onPhotoChange,
  isAdmin,
  onNameChange,
  onTransferAdmin,
  onLeaveGroup,
  onDeleteGroup,
}) {
  const [error, setError] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [groupName, setGroupName] = useState(conversation.name);
  const [selectedMember, setSelectedMember] = useState(null);

  const handleTransferAdmin = async () => {
    if (!isAdmin || !selectedMember) return;

    try {
      setError("");
      await onTransferAdmin(conversation.id, selectedMember.userId);
      setSelectedMember(null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to transfer admin rights.",
      );
    }
  };

  const handlePhotoChange = async (e) => {
    if (!isAdmin) return;

    const file = e.target.files[0];
    e.target.value = "";

    if (!file) return;

    try {
      setError("");
      await onPhotoChange(file);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update group photo.");
    }
  };

  const handleSave = async () => {
    if (!groupName.trim()) {
      setError("Group name cannot be empty.");
      return;
    }

    try {
      setError("");
      await onNameChange(conversation.id, groupName.trim());
      setIsEditingName(false);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update group name.");
    }
  };
  // leave
  const handleLeaveGroup = async () => {
    if (!window.confirm("Are you sure you want to leave this group?")) return;

    try {
      setError("");
      await onLeaveGroup(conversation.id);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to leave group.");
    }
  };
  // delete
  const handleDeleteGroup = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this group? This cannot be undone.",
      )
    )
      return;

    try {
      setError("");
      await onDeleteGroup(conversation.id);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete group.");
    }
  };
  return (
    <div className="group-info-overlay">
      <div className="group-info" role="dialog" aria-modal="true" aria-labelledby="group-info-title">
        <div className="group-info-header">
          <h3 id="group-info-title">Group Info</h3>
          <button type="button" autoFocus onClick={onClose} aria-label="Close group details">
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="group-info-profile">
          <label
            className={`group-info-avatar ${isAdmin ? "clickable" : ""}`}
            onClick={(e) => {
              if (!isAdmin) e.preventDefault();
            }}
          >
            <span className="group-photo-preview">
              {conversation.photoUrl ? (
                <img src={conversation.photoUrl} alt={conversation.name} />
              ) : (
                <span>{conversation.name.charAt(0).toUpperCase()}</span>
              )}
            </span>
            <span className="group-photo-camera" aria-hidden="true"><Camera size={16} /></span>

            <input
              className="group-photo-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoChange}
              disabled={!isAdmin}
              aria-label="Upload group photo"
            />
          </label>

          {isEditingName ? (
            <div className="group-name-editor">
              <input
                aria-label="Group name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />
              <button className="group-primary" type="button" onClick={handleSave}>
                <Check size={14} aria-hidden="true" /> Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupName(conversation.name);
                  setIsEditingName(false);
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="group-name">
              <h2>{conversation.name}</h2>
              {isAdmin && (
                <button type="button" aria-label="Edit group name" onClick={() => setIsEditingName(true)}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          <p>{conversation.members.length} {conversation.members.length === 1 ? "member" : "members"}</p>
        </div>

        {error && <p className="error-message">{error}</p>}

        <div className="group-info-members">
          <h3 id="group-members-title">Members <span>{conversation.members.length}</span></h3>

          <div className="group-member-list" role="region" aria-labelledby="group-members-title" tabIndex={0}>
            {conversation.members.map((member) => (
              <div className="group-info-member" key={member.userId}>
                <div className="group-info-member-avatar">
                  {member.user.photoUrl ? (
                    <img src={member.user.photoUrl} alt={member.user.firstName} />
                  ) : (
                    <span>{member.user.firstName.charAt(0).toUpperCase()}</span>
                  )}
                </div>

                <div className="group-info-member-details">
                  <p>
                    {member.user.firstName} {member.user.lastName}
                  </p>
                  <span>@{member.user.username}</span>
                </div>

                {member.isAdmin && <span className="admin-label"><ShieldCheck size={13} aria-hidden="true" /> Admin</span>}

                {isAdmin && !member.isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setSelectedMember(member);
                    }}
                  >
                    <UserRoundPlus size={14} aria-hidden="true" /> Select
                  </button>
                )}
              </div>
            ))}
          </div>

          {selectedMember && (
            <div className="admin-transfer-confirmation">
              <p>
                Give admin rights to {selectedMember.user.firstName}{" "}
                {selectedMember.user.lastName}?
              </p>

              <button className="group-primary" type="button" onClick={handleTransferAdmin}>
                <ShieldCheck size={14} aria-hidden="true" /> Confirm transfer
              </button>

              <button type="button" onClick={() => setSelectedMember(null)}>
                Cancel
              </button>
            </div>
          )}
        </div>
        <div className="group-info-actions">
          {isAdmin ? (
            <button type="button" onClick={handleDeleteGroup}>
              <Trash2 size={14} aria-hidden="true" /> Delete Group
            </button>
          ) : (
            <button type="button" onClick={handleLeaveGroup}>
              <LogOut size={15} aria-hidden="true" /> Leave Group
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


