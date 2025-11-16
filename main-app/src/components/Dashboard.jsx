import { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

const Dashboard = ({ user }) => {
    const [hasSubscription, setHasSubscription] = useState(false);
    const [websites, setWebsites] = useState([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [subdomain, setSubdomain] = useState("");
    const [siteName, setSiteName] = useState("");

    const fetchDashboardData = async () => {
        try {
            const token = await user.getIdToken();
            const response = await fetch(`/api/clients/1/dashboard`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json();
            setWebsites(data.websites);
            setHasSubscription(!!data.subscription);
        } catch (error) {
            console.error("Error fetching dashboard:", error);
        }
    };

    useEffect(() => {
        return () => fetchDashboardData();
    }, []);

    const handleSubscribe = async () => {
        try {
            const token = await user.getIdToken();
            await fetch("/api/subscriptions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ client_id: 1 }), // In real app, get from user data
            });
            setHasSubscription(true);
            alert("Subscription activated successfully!");
        } catch (error) {
            console.error("Error creating subscription:", error);
        }
    };

    const handleCreateWebsite = async (e) => {
        e.preventDefault();
        try {
            const token = await user.getIdToken();
            const response = await fetch("/api/websites", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    client_id: 1,
                    subdomain: subdomain.toLowerCase(),
                    site_name: siteName,
                }),
            });

            const newWebsite = await response.json();
            setWebsites([...websites, newWebsite]);
            setShowCreateForm(false);
            setSubdomain("");
            setSiteName("");
            alert(`Website created successfully! Visit: ${newWebsite.url}`);
        } catch (error) {
            console.error("Error creating website:", error);
            alert("Error creating website. Subdomain might be taken.");
        }
    };

    const handleSignOut = () => {
        signOut(auth);
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <nav className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-semibold">
                                Folify Dashboard
                            </h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span>Welcome, {user.email}</span>
                            <button
                                onClick={handleSignOut}
                                className="bg-gray-500 text-white px-4 py-2 rounded"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    {!hasSubscription ? (
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <h2 className="text-2xl font-bold mb-4">
                                Get Started
                            </h2>
                            <p className="mb-4">
                                Subscribe to create your website
                            </p>
                            <button
                                onClick={handleSubscribe}
                                className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600"
                            >
                                Activate Subscription (Demo)
                            </button>
                        </div>
                    ) : (
                        <div>
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold">
                                    Your Websites
                                </h2>
                                <button
                                    onClick={() => setShowCreateForm(true)}
                                    className="bg-blue-500 text-white px-4 py-2 rounded"
                                >
                                    Create New Website
                                </button>
                            </div>

                            {showCreateForm && (
                                <div className="bg-white rounded-lg shadow p-6 mb-6">
                                    <h3 className="text-lg font-semibold mb-4">
                                        Create New Website
                                    </h3>
                                    <form onSubmit={handleCreateWebsite}>
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-gray-700">
                                                Site Name
                                            </label>
                                            <input
                                                type="text"
                                                value={siteName}
                                                onChange={(e) =>
                                                    setSiteName(e.target.value)
                                                }
                                                className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                                required
                                            />
                                        </div>
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-gray-700">
                                                Subdomain
                                            </label>
                                            <div className="mt-1 flex rounded-md shadow-sm">
                                                <input
                                                    type="text"
                                                    value={subdomain}
                                                    onChange={(e) =>
                                                        setSubdomain(
                                                            e.target.value.replace(
                                                                /[^a-zA-Z0-9]/g,
                                                                ""
                                                            )
                                                        )
                                                    }
                                                    className="flex-1 border border-gray-300 rounded-l-md p-2"
                                                    required
                                                />
                                                <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500">
                                                    .folify.site
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex space-x-2">
                                            <button
                                                type="submit"
                                                className="bg-green-500 text-white px-4 py-2 rounded"
                                            >
                                                Create Website
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowCreateForm(false)
                                                }
                                                className="bg-gray-500 text-white px-4 py-2 rounded"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {websites.map((website) => (
                                    <div
                                        key={website.id}
                                        className="bg-white rounded-lg shadow p-6"
                                    >
                                        <h3 className="text-lg font-semibold">
                                            {website.site_name}
                                        </h3>
                                        <p className="text-gray-600">
                                            http://{website.subdomain}
                                            .folify.site
                                        </p>
                                        <div className="mt-4">
                                            <a
                                                href={`http://${website.subdomain}.folify.site`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-blue-500 text-white px-4 py-2 rounded inline-block"
                                            >
                                                Visit Website
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
