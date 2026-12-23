import { Link, useRouteError, isRouteErrorResponse } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import "../../styles/errorPage.css";

export function ErrorPage() {
  const error = useRouteError();

  const isNotFound =
    error == null || (isRouteErrorResponse(error) && error.status === 404);

  return (
    <main className="weave-error">
      <div className="weave-error-content">
        <span className="weave-error-brand">weave.</span>

        <div className="weave-error-illustration">
          <span className="weave-error-number">
            {isNotFound ? "404" : "Oops"}
          </span>

          <svg
            className="weave-error-threads"
            viewBox="0 0 420 120"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="weave-thread olive-thread"
              d="M 8 78
                 C 45 110, 85 110, 108 75
                 S 140 12, 164 40
                 S 170 92, 193 67"
              pathLength="1"
            />

            <path
              className="weave-thread plum-thread"
              d="M 412 45
                 C 375 8, 335 15, 315 52
                 S 283 112, 258 85
                 S 249 32, 227 59"
              pathLength="1"
            />
          </svg>
        </div>

        <h1>
          {isNotFound
            ? "Looks like we've lost a thread."
            : "Something got tangled."}
        </h1>

        <p className="weave-error-description">
          {isNotFound
            ? "The page you're looking for doesn't exist or may have been moved."
            : "Something unexpected happened. Please try again."}
        </p>

        <div className="weave-error-actions">
          {!isNotFound && (
            <button
              type="button"
              className="weave-error-retry"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={17} />
              Try again
            </button>
          )}

          <Link to="/" className="weave-error-back">
            <ArrowLeft size={18} />
            Back to Weave
          </Link>
        </div>

        <p className="weave-error-support">Let's get you connected again.</p>
      </div>
    </main>
  );
}
