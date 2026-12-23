import { useState, useEffect } from "react";
import {
  deleteAccount,
  getMyProfile,
  updateMyProfile,
  updateProfilePhoto,
} from "../../api/user.api";
import { useAuth } from "../../Context/useAuth";
import { useNavigate } from "react-router-dom";

import { Camera, Mail, Pencil, Phone, ShieldAlert, Trash2, UserRound } from "lucide-react";
import "./UserProfile.css";
import "./Profile.css";

export function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [isUploading, setIsUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const { clearSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await getMyProfile();
        const user = response.data.user;

        const userData = {
          ...user,
          phoneNumber: user.phoneNumber || "",
          bio: user.bio || "",
        };

        setProfile(userData);
        setFormData(userData);
      } catch (error) {
        console.error("Fetch profile error:", error);
        setError(
          error.response?.data?.message || "Unable to load your profile.",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFieldErrors((prev) => ({
      ...prev,
      [name]: undefined,
    }));
  };

  const handleEdit = () => {
    setFormData(profile);
    setFieldErrors({});
    setSaveError("");
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormData(profile);
    setFieldErrors({});
    setSaveError("");
    setIsEditing(false);
    setSelectedPhoto(null);
    setPhotoError("");
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setSaveError("");
      setFieldErrors({});

      const response = await updateMyProfile({
        firstName: formData.firstName,
        lastName: formData.lastName,
        username: formData.username,
        bio: formData.bio,
        phoneNumber: formData.phoneNumber.trim() || null,
      });
      let updatedUser = response.data.user;

      if (selectedPhoto) {
        if (selectedPhoto) {
          try {
            const photoFormData = new FormData();
            photoFormData.append("photo", selectedPhoto);

            const photoResponse = await updateProfilePhoto(photoFormData);

            updatedUser = {
              ...updatedUser,
              ...photoResponse.data.user,
            };
          } catch (error) {
            setPhotoError(
              error.response?.data?.message ||
                "Unable to upload profile photo.",
            );
            return;
          }
        }
      }

      const normalizedUser = {
        ...updatedUser,
        phoneNumber: updatedUser.phoneNumber || "",
        bio: updatedUser.bio || "",
      };

      setProfile(normalizedUser);
      setFormData(normalizedUser);
      setSelectedPhoto(null);
      setIsEditing(false);
    } catch (error) {
      console.error("Update profile error:", error);

      setSaveError(
        error.response?.data?.errors
          ? ""
          : error.response?.data?.message || "Unable to update profile.",
      );

      setFieldErrors(error.response?.data?.errors || {});
    } finally {
      setIsSaving(false);
    }
  };

  // pfp
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setSelectedPhoto(file);
    setPhotoError("");
  };
  const avatarInitial = profile?.firstName?.charAt(0)?.toUpperCase() || "U";
  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);
      setDeleteError("");

      await deleteAccount();

      clearSession();
      navigate("/login", { replace: true });
    } catch (error) {
      setDeleteError(
        error.response?.data?.message || "Failed to delete account.",
      );
    } finally {
      setIsDeleting(false);
    }
  };
  if (isLoading) return <p className="profile-notice" role="status">Loading profile...</p>;
  if (error) return <p className="profile-notice profile-unavailable" role="alert">{error}</p>;
  if (!profile) return <p className="profile-notice profile-unavailable" role="alert">Profile not found.</p>;

  return (
    <div className="profile-page">
      <header className="account-heading">
        <h1>My Profile</h1>
        <p>Make Weave yours.</p>
      </header>

      <section className="user-profile-card account-identity">
        <div className="profile-cover">
          <svg viewBox="0 0 900 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g fill="none" strokeWidth="1.6" strokeLinecap="round">
              <path
                pathLength="1"
                stroke="#76546E"
                d="M-5 62 C118 -18 223 117 354 59 S537 23 618 66 S802 99 905 33"
              />
              <path
                pathLength="1"
                stroke="#8A9B70"
                d="M-5 31 C124 110 210 15 324 39 S490 109 550 70 C600 37 555 9 535 41 S625 93 714 47 S828 27 905 69"
              />
            </g>
          </svg>
        </div>
        <div className="profile-header">
          <div className="profile-avatar">
            {profile.photoUrl ? (
              <img className="user-profile-avatar" src={profile.photoUrl} alt="" />
            ) : (
              avatarInitial
            )}
          </div>

          <div className="profile-info">
            <h2>
              {profile.firstName} {profile.lastName}
            </h2>
            <p>@{profile.username}</p>
          </div>

          {!isEditing ? (
            <button onClick={handleEdit} className="edit-profile-btn">
              <Pencil size={16} aria-hidden="true" /> Edit Profile
            </button>
          ) : (
            <div className="profile-actions">
              <button className="account-save" onClick={handleSave} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
              <button onClick={handleCancel} disabled={isSaving}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {saveError && <p className="account-error" role="alert">{saveError}</p>}

      <section className="profile-section">
        <h2><UserRound size={19} aria-hidden="true" /> Personal details</h2>

        {/* Profile Photo */}
        <div className="profile-field account-photo">
          <label htmlFor="account-photo">Profile photo</label>
          <div className="profile-photo-field">
            <div className="profile-avatar">
              {profile.photoUrl ? (
                <img className="user-profile-avatar" src={profile.photoUrl} alt="" />
              ) : (
                avatarInitial
              )}
            </div>

            {isEditing && (
              <div className="photo-container">
                <Camera size={16} aria-hidden="true" />
                <input
                  id="account-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  disabled={isUploading}
                />

                {isUploading && <p role="status">Uploading photo...</p>}
                {photoError && <p className="account-error" role="alert">{photoError}</p>}
              </div>
            )}
          </div>
        </div>

        {/* First Name */}
        <div className="profile-field">
          <label htmlFor="account-firstName">First name</label>
          {isEditing ? (
            <>
              <input
                type="text"
                id="account-firstName"
                aria-invalid={Boolean(fieldErrors.firstName)}
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
              />
              {fieldErrors.firstName && <p className="account-error" role="alert">{fieldErrors.firstName[0]}</p>}
            </>
          ) : (
            <p>{profile.firstName}</p>
          )}
        </div>

        {/* Last Name */}
        <div className="profile-field">
          <label htmlFor="account-lastName">Last name</label>
          {isEditing ? (
            <>
              <input
                type="text"
                id="account-lastName"
                aria-invalid={Boolean(fieldErrors.lastName)}
                name="lastName"
                value={formData.lastName || ""}
                onChange={handleChange}
              />
              {fieldErrors.lastName && <p className="account-error" role="alert">{fieldErrors.lastName[0]}</p>}
            </>
          ) : (
            <p>{profile.lastName}</p>
          )}
        </div>

        {/* Username */}
        <div className="profile-field">
          <label htmlFor="account-username">Username</label>
          {isEditing ? (
            <>
              <input
                type="text"
                id="account-username"
                aria-invalid={Boolean(fieldErrors.username)}
                name="username"
                value={formData.username}
                onChange={handleChange}
              />
              {fieldErrors.username && <p className="account-error" role="alert">{fieldErrors.username[0]}</p>}
            </>
          ) : (
            <p>@{profile.username}</p>
          )}
        </div>

        {/* Bio */}
        <div className="profile-field account-bio">
          <label htmlFor="account-bio">Bio</label>
          {isEditing ? (
            <>
              <textarea
                id="account-bio"
                aria-invalid={Boolean(fieldErrors.bio)}
                name="bio"
                value={formData.bio}
                onChange={handleChange}
              />
              {fieldErrors.bio && <p className="account-error" role="alert">{fieldErrors.bio[0]}</p>}
            </>
          ) : (
            <p>{profile.bio || "No bio added yet."}</p>
          )}
        </div>
      </section>

      <section className="profile-section">
        <h2>Contact information</h2>

        {/* Email */}
        <div className="profile-field account-contact">
          <span className="contact-icon"><Mail size={17} aria-hidden="true" /></span>
          <span className="account-label">Email address</span>
          <p>{profile.email}</p>
        </div>

        {/* Phone Number */}
        <div className="profile-field account-contact">
          <span className="contact-icon"><Phone size={17} aria-hidden="true" /></span>
          <label htmlFor="account-phoneNumber">Phone number</label>
          {isEditing ? (
            <>
              <input
                type="tel"
                id="account-phoneNumber"
                aria-invalid={Boolean(fieldErrors.phoneNumber)}
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
              />
              {fieldErrors.phoneNumber && <p className="account-error" role="alert">{fieldErrors.phoneNumber[0]}</p>}
            </>
          ) : (
            <p>{profile.phoneNumber || "Not added"}</p>
          )}
        </div>
      </section>

      <section className="profile-section danger-zone">
        <h2><ShieldAlert size={19} aria-hidden="true" /> Account removal</h2>
        <p>Deleting your account is permanent and cannot be undone.</p>

        {deleteError && <p className="account-error" role="alert">{deleteError}</p>}

        <button
          className="delete-account-btn"
          onClick={handleDeleteAccount}
          disabled={isDeleting || isSaving || isEditing}
        >
          <Trash2 size={16} aria-hidden="true" />
          {isDeleting ? "Deleting..." : "Delete Account"}
        </button>
      </section>
    </div>
  );
}
