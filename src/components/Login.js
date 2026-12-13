import { useState } from "react";
import API_BASE_URL from "../config/api";

export default function Login({initialUsername ="", onLogin}) {

    const [username, setUsername] = useState(initialUsername);
    const [password, setPassword] = useState("");
    const [, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleLogin(event) {
        event.preventDefault();
        setMessage("");
        setIsSubmitting(true);

        try{
            const response = await fetch(`${API_BASE_URL}/api/users/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                   user_name: username,
                   pwd: password,
                }),
            });

            if(response.status === 401){
                setMessage("Invalid username or password.");
                return;
            }

            if(!response.ok){
                throw new Error(`Server returned ${response.status}`);
            }

            const user = await response.json();
            onLogin(user);
        }
        catch(err){
            setMessage(`Login failed: ${err.message}`);
        }
        finally{
            setIsSubmitting(false);
        }
    }

    return (
        <div className="login-container">
            <h1 className="login-h1">Welcome To <span>Login</span></h1>
            <div>
                <form className="login-form-container" id="login-form-container" onSubmit={handleLogin}>
                    <label className="login-label" htmlFor="login-username-input">UserName </label>
                    <input
                        className="login-input"
                        type="text"
                        placeholder="please enter the username"
                        id="login-username-input"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <label className="login-label" htmlFor="login-password-input">Password </label>
                    <input
                        className="login-input"
                        type="password"
                        placeholder="please enter the password"
                        id="login-password-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    
                    <button className="login-btn" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "LOGGING IN..." : "LOGIN"}
                    </button>
                </form>
            </div>
        </div>
    )
}