import React, { useState, useEffect } from "react";
import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import { auth } from "./firebase";

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            if (user) {
                // Create or get client in backend
                try {
                    const token = await user.getIdToken();
                    await fetch("/api/clients", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            firebase_uid: user.uid,
                            email: user.email,
                            name: user.displayName || user.email.split("@")[0],
                        }),
                    });
                    setUser(user);
                } catch (error) {
                    console.error("Error creating client:", error);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                Loading...
            </div>
        );
    }

    return (
        <Router>
            <div className="min-h-screen bg-gray-100">
                <Routes>
                    <Route
                        path="/login"
                        element={
                            !user ? <Login /> : <Navigate to="/dashboard" />
                        }
                    />
                    <Route
                        path="/dashboard"
                        element={
                            user ? (
                                <Dashboard user={user} />
                            ) : (
                                <Navigate to="/login" />
                            )
                        }
                    />
                    <Route
                        path="/"
                        element={
                            <Navigate to={user ? "/dashboard" : "/login"} />
                        }
                    />
                </Routes>
            </div>
        </Router>
    );
}

export default App;
