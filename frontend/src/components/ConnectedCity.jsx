import cityImage from "../assets/signup-page.jpg";
import "../styles/connectedCity.css";

export function ConnectedCity() {
  return (
    <div className="connected-city">
      <div className="city-scene">
        <img src={cityImage} alt="" className="city-image" />

        <svg
          className="city-connections"
          viewBox="0 0 800 887"
          aria-hidden="true"
        >
          {/* General conversation */}
          <path
            className="city-thread thread-general"
            pathLength="1"
            d="M 155 635
               C 80 480, 310 480, 265 400
               S 380 280, 510 360"
          />

          {/* Decision */}
          <path
            className="city-thread thread-decision"
            pathLength="1"
            d="M 510 360
               C 650 250, 760 420, 638 565"
          />

          {/* Task */}
          <path
            className="city-thread thread-task"
            pathLength="1"
            d="M 638 565
               C 770 650, 500 820, 350 765"
          />

          {/* Update */}
          <path
            className="city-thread thread-update"
            pathLength="1"
            d="M 350 765
               C 200 850, 60 740, 155 635"
          />

          {/* Messages */}
          <g className="city-message message-general">
            <rect x="375" y="305" width="210" height="40" rx="12" />
            <text x="480" y="330">
              Hey! Are you free?
            </text>
          </g>

          <g className="city-message message-decision">
            <rect x="510" y="510" width="245" height="40" rx="12" />
            <text x="632" y="535">
              Let's go with option B.
            </text>
          </g>

          <g className="city-message message-task">
            <rect x="220" y="710" width="245" height="40" rx="12" />
            <text x="342" y="735">
              Send the final designs.
            </text>
          </g>

          <g className="city-message message-update">
            <rect x="45" y="580" width="220" height="40" rx="12" />
            <text x="155" y="605">
              ✓ Task completed!
            </text>
          </g>
        </svg>
      </div>

      <div className="city-brand">weave.</div>

      <div className="city-caption">
        <h2>Connections bring colour to our world.</h2>
        <p>Every conversation starts a thread.</p>
      </div>
    </div>
  );
}
