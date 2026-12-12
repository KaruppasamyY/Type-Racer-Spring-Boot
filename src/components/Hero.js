import { useEffect, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { setTimer } from "../Actions";
import car1 from "../images/car_red.png"
import trophy from "../images/flag_finish.png"
import track from "../images/track_tile.png"
import RaceTrack from "./RaceTrack";

export default function Hero({user}) {

    const timer = useSelector(state => state.timer);
    const dispatch = useDispatch();

    const [isRunning, setIsRunning] = useState(false);
    const [text, setText] = useState('');
    const [latestWord, setLatestWord] = useState('');
    const [latestLetter, setLatestLetter] = useState('');
    const [quotes, setQuotes] = useState([]);
    const [quote, setQuote] = useState(null);
    const [wpm, setWpm] = useState(0);
    const [lengthOfQuote, setLengthOfQuote] = useState(0);
    const [quoteId, setQuoteId] = useState("");
    const [message, setMessage] = useState("");

    const [raceId, setRaceId] = useState("");
    const [participantCount, setParticipantCount] = useState(0);
    const [countdown, setCountdown] = useState(20);
    const [isMatching, setIsMatching] = useState(false);

    const [participantId, setParticipantId] = useState(null);
    const [placement, setPlacement] = useState(null);
    const finishSubmitted = useRef(false);
    const timeoutSubmitted = useRef(false);

    const [players, setPlayers] = useState([]);
    const progressRef = useRef({ typedChars: 0, wpm: 0 });
    const raceDeadlineRef = useRef(null);

    const [isRaceActive, setIsRaceActive] = useState(false);
    const orderedPlayers = [
        ...players.filter((player) => player.user_id === user.user_id),
        ...players.filter((player) => player.user_id !== user.user_id),
    ];

    let correctLength = 0;
    while (
        quote &&
        correctLength < text.length &&
        text[correctLength] === quote[correctLength]
    ) {
        correctLength += 1;
    }

    progressRef.current = {
        typedChars: correctLength,
        wpm,
    };

    const hasIncorrectCharacters = quote
        ? Array.from(text).some((character, index) => character !== quote[index])
        : false;

    const track_width = 695; //Race Distance
    const car_width = -18;
    const max_travel = track_width - car_width;

    const progressRatio = lengthOfQuote > 0
        ? correctLength / lengthOfQuote
        : 0;
    const car_X = progressRatio * max_travel;

    // calculating the wpm
    useEffect(() => {
        if (!isRunning || lengthOfQuote === 0 || text === quote) {
            return;
        }
        const timeElapsed = 60 - timer;
        if (timeElapsed <= 0) {
            return;
        }
        const grossWpm = Math.floor((correctLength / 5) / (timeElapsed / 60));
        setWpm(grossWpm);
    }, [isRunning, correctLength, timer, lengthOfQuote, text, quote]);

    // Keep the display aligned to the server-provided race deadline.
    useEffect(() => {
        if (!isRunning || raceDeadlineRef.current == null) return;

        let lastSecond = null;
        const updateTimer = () => {
            const seconds = Math.max(
                0,
                Math.ceil((raceDeadlineRef.current - performance.now()) / 1000)
            );

            if (seconds !== lastSecond) {
                lastSecond = seconds;
                dispatch(setTimer(seconds));
            }
        };

        updateTimer();
        const intervalId = window.setInterval(updateTimer, 100);
        return () => window.clearInterval(intervalId);
    }, [dispatch, isRunning]);

    //resetting the timer based on the condition
    useEffect(() => {
        if (timer <= 0 && isRunning) {
            setIsRunning(false);

            if (!timeoutSubmitted.current && raceId) {
                timeoutSubmitted.current = true;

                fetch(
                    `http://localhost:8080/api/participants/race/${raceId}/timeout`,
                    { method: "PUT" }
                ).catch((error) => {
                    timeoutSubmitted.current = false;
                    setMessage(error.message);
                });
            }
        }
    }, [timer, isRunning, raceId]);

    //fetching the quotes from the API
    useEffect(() => {
        async function fetchQuotes() {
            const res = await fetch('https://dummyjson.com/quotes?limit=0&skip=10&select=quote');
            const data = await res.json();
            setQuotes(data.quotes);
        };
        fetchQuotes();
    }, []);

    useEffect(() => {
        if (!raceId || !isRunning) return;

        let active = true;

        const refreshPlayers = async () => {
            try {
                const response = await fetch(
                    `http://localhost:8080/api/races/${raceId}/lobby`
                );

                if (!response.ok) {
                    throw new Error(`Failed to refresh players: ${response.status}`);
                }

                const lobby = await response.json();
                if (!active) return;

                setPlayers(lobby.participants || []);
                if (lobby.status === "finished" || lobby.status === "cancelled") {
                    setIsRunning(false);
                    setIsRaceActive(false);
                }
            } catch (error) {
                if (active) setMessage(error.message);
            }
        };

        refreshPlayers();
        const intervalId = window.setInterval(refreshPlayers, 500);

        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [raceId, isRunning]);

    useEffect(() => {
        if (!isRunning || !participantId) return;

        let active = true;
        let requestInProgress = false;

        const sendProgress = async () => {
            if (requestInProgress) return;
            requestInProgress = true;

            try {
                const { typedChars, wpm: currentWpm } = progressRef.current;
                const response = await fetch(
                    `http://localhost:8080/api/participants/${participantId}/progress?typedChars=${typedChars}&wpm=${currentWpm}`,
                    { method: "PUT" }
                );

                if (!response.ok) {
                    throw new Error(`Failed to update progress: ${response.status}`);
                }
            } catch (error) {
                if (active) setMessage(error.message);
            } finally {
                requestInProgress = false;
            }
        };

        const intervalId = window.setInterval(sendProgress, 500);

        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [isRunning, participantId]);

    // Keep refreshing player progress until every player has finished.
    useEffect(() => {
        if (!raceId || !isRaceActive) return;

        let active = true;

        const refreshPlayers = async () => {
            try {
                const response = await fetch(
                    `http://localhost:8080/api/races/${raceId}/lobby`
                );

                if (!response.ok) {
                    throw new Error(`Failed to refresh players: ${response.status}`);
                }

                const lobby = await response.json();
                if (!active) return;

                const updatedPlayers = lobby.participants || [];
                setPlayers(updatedPlayers);

                if (
                    updatedPlayers.length >= lobby.participant_count &&
                    updatedPlayers.length > 0 &&
                    updatedPlayers.every((player) => player.finished)
                ) {
                    setIsRaceActive(false);
                }
            } catch (error) {
                if (active) setMessage(error.message);
            }
        };

        refreshPlayers();
        const intervalId = window.setInterval(refreshPlayers, 500);

        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [raceId, isRaceActive]);

    //input element handling function
    const handleChange = (event) => {
        const currentText = quote
            ? event.target.value.slice(0, quote.length)
            : "";
        setText(currentText);

        if (currentText === quote) {
            const timeElapsed = Math.max(1, 60 - timer);
            const finalwpm = Math.floor((quote.length / 5) / (timeElapsed / 60));
            if(timer > 0){
                setWpm(finalwpm);
                setIsRunning(false);
                submitRaceResult(finalwpm).catch((error) => {
                    setMessage(error.message);
                });
            }
        }

        const words = currentText.trim().split(/\s+/).filter(Boolean);

        const latestWord = words[words.length - 1] || '';
        setLatestWord(latestWord);

        const typedChar = event.nativeEvent.data;
        if (typedChar) {
            setLatestLetter(typedChar);
        } else {
            setLatestLetter(currentText.slice(-1));
        }
    };

    const waitForRaceStart = async (race) => {
        const deadline = new Date(race.deadline).getTime();
        let lobby = race;

        while (lobby.status === "waiting") {
            setCountdown(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

            await new Promise((resolve) => window.setTimeout(resolve, 500));

            const response = await fetch(
                `http://localhost:8080/api/races/${race.race_id}/lobby`
            );

            if (!response.ok) {
                throw new Error(`Failed to check race status: ${response.status}`);
            }

            lobby = await response.json();
            setParticipantCount(lobby.participant_count);
            setPlayers(lobby.participants || []);
        }

        if (lobby.status === "cancelled") {
            throw new Error("Not enough players joined. Please try again.");
        }

        if (lobby.status === "finished") {
            throw new Error("This race has already finished. Please start another race.");
        }

        if (lobby.status !== "in_progress") {
            throw new Error(`Unexpected race status: ${lobby.status}`);
        }

        return lobby;
    };

    // start button handling
    const handleStart = async () => {
        if (quotes.length === 0 || !user) return;

        finishSubmitted.current = false;
        timeoutSubmitted.current = false;
        setParticipantId(null);
        setPlacement(null);
        setIsRaceActive(false);

        setMessage("");
        setIsMatching(true);

        try {
            const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

            const response = await fetch("http://localhost:8080/api/races/match", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: user.user_id,
                    text_id: randomQuote.id,
                }),
            });

            if (!response.ok) {
                throw new Error(`Failed to join matchmaking: ${response.status}`);
            }

            const race = await response.json();
            setParticipantId(race.participant_id);
            setPlayers(race.participants || []);

            const sharedQuote = quotes.find(
                (item) => Number(item.id) === Number(race.text_id)
            );

            if (!sharedQuote) {
                throw new Error("The quote for this race was not found.");
            }

            setRaceId(race.race_id);
            setParticipantCount(race.participant_count);
            setCountdown(
                Math.max(
                    0,
                    Math.ceil((new Date(race.deadline).getTime() - Date.now()) / 1000)
                )
            );
            setQuote(sharedQuote.quote);
            setQuoteId(String(sharedQuote.id));
            setLengthOfQuote(sharedQuote.quote.length);
            setText("");
            setWpm(0);

            const startedRace = await waitForRaceStart(race);

            if (startedRace.remaining_ms == null) {
                throw new Error("Race start time was not returned.");
            }

            raceDeadlineRef.current = performance.now() + startedRace.remaining_ms;
            dispatch(setTimer(Math.ceil(startedRace.remaining_ms / 1000)));
            setIsRaceActive(true);
            setIsRunning(true);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setIsMatching(false);
        }
    };

    const submitRaceResult = async (finalWpm) => {
        if (finishSubmitted.current || !participantId) return;

        finishSubmitted.current = true;

        try {
            const response = await fetch(
                `http://localhost:8080/api/participants/${participantId}/finish?wpm=${finalWpm}&typedChars=${quote.length}`,
                { method: "PUT" }
            );

            if (!response.ok) {
                throw new Error(`Failed to save race result: ${response.status}`);
            }

            const result = await response.json();
            setPlacement(result.placement);
        } catch (error) {
            finishSubmitted.current = false;
            throw error;
        }
    };

    return (
        // <div className="hero-container">

        //     <h3>Remaining Time: <span style={{ color: timer > 20 ? "rgb(255 232 23 / 1)" : "red" }}>{timer}</span></h3>
        //     <div className="typing-container">

        //         <p className="progress">Progress Ratio: <span>{Math.round(progressRatio * 100)}%</span></p>
        //         <div className="track">
        //             <p className="user-name" style={{ transform: `translateX(${car_X}px)` }}><strong>{user.user_name}</strong></p>
        //             <img className="car-red" src={car1} alt="" style={{ transform: `translateX(${car_X}px) scaleX(-1)` }}></img>
        //             <div style={{ width: `${track_width}px`, position: `relative` }}>
        //                 <img className="track-img" src={track} alt=""></img>
        //             </div>
        //             <img className="finish-flag" src={trophy} alt=""></img>
        //             <div className="wpm-container">
        //                 <p className="wpm">{wpm} WPM</p>
        //             </div>
        //         </div>

        //         <h3 className="quote-display">
        //             {quote && quote.split("").map((character, index) => {
        //                 const classNames = ["quote-character"];
        //                 const isTyped = index < text.length;

        //                 if (isTyped) {
        //                     classNames.push(
        //                         text[index] === character
        //                             ? "quote-character-correct"
        //                             : "quote-character-incorrect"
        //                     );
        //                 }

        //                 if (index === Math.min(text.length, quote.length - 1)) {
        //                     classNames.push("quote-character-current");
        //                 }

        //                 return (
        //                     <span className={classNames.join(" ")} key={index}>
        //                         {character}
        //                     </span>
        //                 );
        //             })}
        //         </h3>

        //         <input
        //             className={hasIncorrectCharacters ? "typing-input typing-input-error" : "typing-input"}
        //             type="text"
        //             placeholder="type the above text here"
        //             value={text}
        //             onChange={handleChange}
        //             maxLength={quote ? quote.length : undefined}
        //             disabled={!isRunning}
        //         />

        //     </div>
        //     <button className="race-btn" id="race-btn" onClick={handleStart} disabled={isRunning || timer < 0}>
        //         {wpm > 0 || timer === 0 || progressRatio > 0 || isRunning ? "RACE AGAIN" : "START RACE"}
        //     </button>

        // </div>
        <div className="hero-container">
            <h3>
                Remaining Time:{" "}
                <span style={{ color: timer > 20 ? "rgb(255 232 23 / 1)" : "red" }}>
                    {timer}
                </span>
            </h3>

            {isMatching && (
                <p>
                    Players: {participantCount}/5 — Starting in {countdown}s
                </p>
            )}

            {message && <p>{message}</p>}

            <div className="race-tracks">
                {orderedPlayers.map((player) => (
                    <RaceTrack
                        key={player.participant_id}
                        player={player}
                        quoteLength={lengthOfQuote}
                        currentUserId={user.user_id}
                    />
                ))}
            </div>

            {quote && (
                <div className="typing-container">
                    <h3 className="quote-display">
                        {quote.split("").map((character, index) => {
                            const classNames = ["quote-character"];

                            if (index < text.length) {
                                classNames.push(
                                    text[index] === character
                                        ? "quote-character-correct"
                                        : "quote-character-incorrect"
                                );
                            }

                            if (index === Math.min(text.length, quote.length - 1)) {
                                classNames.push("quote-character-current");
                            }

                            return (
                                <span className={classNames.join(" ")} key={index}>
                                    {character}
                                </span>
                            );
                        })}
                    </h3>

                    <input
                        className={
                            hasIncorrectCharacters
                                ? "typing-input typing-input-error"
                                : "typing-input"
                        }
                        value={text}
                        onChange={handleChange}
                        maxLength={quote.length}
                        disabled={!isRunning}
                        placeholder="Type the above text here"
                    />
                </div>
            )}

            {placement && <p>Finished in place {placement}</p>}

            <button
                className="race-btn"
                id="race-btn"
                onClick={handleStart}
                disabled={isRunning || isMatching || timer < 0}
            >
                {isMatching ? "FINDING PLAYERS..." : "START RACE"}
            </button>
        </div>
    )
}