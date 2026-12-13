import { useState } from "react"
import API_BASE_URL from "../config/api";

export default function Register({onRegistered, onShowLogin}) {

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [, setMessage] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch(`${API_BASE_URL}/api/users/register`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({user_name: username, pwd: password}),
            });

            if(!response.ok){
                throw new Error("Server Error: " + response.status);
            }

            onRegistered(username);
            setMessage("registered Successfully");
            setUsername("");
            setPassword("");
        }
        catch(err){
            setMessage(`Registration failed: ${err.message}`);
        }
    }

    return (
        <div className="register-container">
            <h1 className="register-h1">Welcome To <span>Type Racer</span></h1>
            <h2 className="register-h2">Please <span>Register</span> Here</h2>

            <div>
                <form className="register-form-container" onSubmit={handleRegister}>
                    <label className="register-label" htmlFor="register-username-input">UserName </label>
                    <input 
                        className="register-input"
                        type="text" 
                        placeholder="  Please Enter Your Username" 
                        name="username" 
                        id="register-username-input" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)} 
                        required 
                    />

                    <label className="register-label" htmlFor="register-password-input">Password </label>
                    <input
                        className="register-input"
                        type="password" 
                        placeholder="   Please Enter The Password" 
                        name="password" 
                        id="register-password-input" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button className="register-btn" type="submit">REGISTER</button>

                    <div className="redirect-container">
                        <p className="register-p">Already have the account!</p>
                        <button className="redirect-btn" type="button" onClick={() => onShowLogin(username)}>LOGIN</button>
                    </div>
                </form>
            </div>
        </div>
    )
}