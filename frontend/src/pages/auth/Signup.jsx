import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { signup } from "../../api/auth.api";
import { useAuth } from "../../Context/useAuth";

export function Signup() {
  // tells us where we are and what navigation information came along.
  const location = useLocation();
  const navigate = useNavigate();

  const { setSession } = useAuth();

  // Get verification token from Login page
  const verificationToken = location.state?.verificationToken;

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  // Redirect users who haven't verified their email
  useEffect(() => {
    if (!verificationToken) {
      navigate("/login", {
        replace: true,
        state: {
          message: "Please verify your email before creating an account.",
        },
      });
    }
  }, [verificationToken, navigate]);
  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!verificationToken) return;
    // verification token exists
    setLoading(true);
    setMessage("");

    try {
      const response = await signup({
        firstName,
        lastName,
        username,
        verificationToken,
      });

      setSession(response.data);

      navigate("/", { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };
  if (!verificationToken) {
    return null;
  }
  return (
    <div className="signup-container">
      <h2>Create your account</h2>
      <form onSubmit={handleSignUp}>
        <label htmlFor="firstName">First Name</label>
        <input
          id="firstName"
          type="text"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
        />

        <label htmlFor="lastName">Last Name</label>
        <input
          id="lastName"
          type="text"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
        />

        <label htmlFor="username">Username</label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
        </button>
        {message && <p>{message}</p>}
      </form>
    </div>
  );
}
