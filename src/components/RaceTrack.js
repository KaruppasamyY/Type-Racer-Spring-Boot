// RaceTrack.js
import car1 from "../images/car_red.png";
import trophy from "../images/flag_finish.png";
import track from "../images/track_tile.png";

export default function RaceTrack({ player, quoteLength, currentUserId }) {
    const trackWidth = 695;
    const maxTravel = trackWidth + 18;
    const progress = quoteLength > 0
        ? Math.max(0, Math.min(1, player.typed_chars / quoteLength))
        : 0;
    const carX = progress * maxTravel;
    const finishTime = player.timed_out
        ? "Timed out"
        : player.finish_time_ms == null
            ? "Racing"
            : `${(player.finish_time_ms / 1000).toFixed(2)}s`;

    return (
        <div className="player-track">
            <p>
                <strong>
                    {player.user_name}
                    {player.user_id === currentUserId ? " (You)" : ""}
                </strong>
            </p>

            <div className="track">
                <img
                    className="car-red"
                    src={car1}
                    alt=""
                    style={{ transform: `translateX(${carX}px) scaleX(-1)` }}
                />
                <div style={{ width: `${trackWidth}px`, position: "relative" }}>
                    <img className="track-img" src={track} alt="" />
                </div>
                <img className="finish-flag" src={trophy} alt="" />
            </div>

            <p>{player.wpm} WPM · {finishTime}</p>
        </div>
    );
}