import { useState } from "react";
import { sendOTP, verifyOTP, login } from "../../api/auth.api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../Context/useAuth";
import { GoogleLogin } from "@react-oauth/google";
import { googleLogin } from "../../api/auth.api";
import { useLocation } from "react-router-dom";
export function Login() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false); // otp loading
  const [message, setMessage] = useState("");

  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const location = useLocation();

  const redirectMessage = location.state?.message;
  // handle submit send-otp
  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setOtp("");

    try {
      const response = await sendOTP(email);

      setMessage(response.data.message || "OTP sent successfully!");
      setShowOtp(true);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    setVerifying(true);
    setMessage("");

    try {
      const response = await verifyOTP(email, otp);
      const data = response.data;

      // new user -> signup

      if (data.isNewUser) {
        navigate("/register", {
          state: {
            verificationToken: data.verificationToken, // additional info to that page
          },
        });
        return;
      }

      // Existing user: complete login
      const loginResponse = await login(data.verificationToken);

      setSession(loginResponse.data);

      navigate("/");
    } catch (error) {
      setMessage(error.response?.data?.message || "OTP verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  // google login
  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setMessage("");

    try {
      const idToken = credentialResponse.credential; // frontend gets credential after sucess authentication

      const response = await googleLogin(idToken);
      console.log("Google login response:", response.data);
      setSession(response.data);

      navigate("/", { replace: true }); //Clicking Back won't take the user to that previous Login entry.
    } catch (error) {
      setMessage(error.response?.data?.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="login-container">
      <div className="auth-wordmark">weave.</div>

      <h1>Good to see you again.</h1>

      <p className="login-subtitle">
        Pick up the threads of your conversations.
      </p>
      {redirectMessage && <p>{redirectMessage}</p>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="login-email-input">Email Address</label>

        <input
          id="login-email-input"
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send OTP"}
        </button>

        {message && <p>{message}</p>}
        {showOtp && (
          <div className="show-otp-container">
            <label htmlFor="otp-input">Enter OTP :</label>
            <input
              type="text"
              id="otp-input"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
            />
            <button
              type="button"
              onClick={handleVerifyOTP}
              disabled={verifying || otp.length !== 6}
            >
              {verifying ? "Verifying..." : "Verify OTP"}
            </button>
          </div>
        )}
      </form>
      <div className="auth-divider">or continue with</div>

      <div className="google-login">
        <GoogleLogin
          theme="filled_black"
          width="360"
          onSuccess={handleGoogleSuccess}
          onError={() => setMessage("Google sign-in failed.")}
        />
      </div>
      <p className="auth-footer">
        Different people. Countless threads. One Weave.
      </p>
    </div>
  );
}
