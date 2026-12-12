import { useState } from "react"
import Register from "./components/Register"
import Login from "./components/Login"
import Navbar from "./components/Navbar"
import Hero from "./components/Hero"

export default function App() {

  const [page, setpage] = useState("register");
  const [registeredUsername, setResgisteredUsername] = useState("");
  const [loggedInUser, setloggedInUser] = useState(null);

  function handleRegistered(username){
    setResgisteredUsername(username);
    setpage("login");
  }

  function handleLogin(user){
    setloggedInUser(user);
    setpage("game");
  }

  function handleShowlogin(username){
    setResgisteredUsername(username);
    setpage("login");
  }

  return (
    <div className="App-Container">
      { page === "register" && (<Register onRegistered={handleRegistered} onShowLogin={handleShowlogin} />) }
      { page === "login" && (<Login initialUsername={registeredUsername} onLogin={handleLogin} />) }
      { page === "game" && (
        <div>
          <Navbar />
          <Hero user={loggedInUser} />
        </div>
      ) }
    </div>
  )
}