import { useEffect, useState } from "react";

function App() {
    const [websiteData, setWebsiteData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const subdomain = window.location.hostname.split(".")[0];

        fetch(`${import.meta.env.VITE_API_URL}/websites/${subdomain}`)
            .then((response) => response.json())
            .then((data) => {
                setWebsiteData(data);
                setLoading(false);
            })
            .catch((error) => {
                console.error("Error fetching website data:", error);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                Loading...
            </div>
        );
    }

    if (!websiteData || !websiteData.is_active) {
        return (
            <div className="min-h-screen bg-red-50 flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-red-600 mb-4">
                        Website Not Available
                    </h1>
                    <p className="text-red-500">
                        {websiteData?.days_until_expiry <= -3
                            ? "This website has been suspended due to non-payment."
                            : "Your subscription has expired. Please renew to continue."}
                    </p>
                    <a
                        href={import.meta.env.VITE_APP_URL}
                        className="mt-4 inline-block bg-blue-500 text-white px-6 py-2 rounded"
                    >
                        Go to Dashboard
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
            <div className="container mx-auto px-4 py-16">
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">
                        Welcome to {websiteData.site_name}
                    </h1>
                    <p className="text-xl text-gray-600 mb-8">
                        Built with Folify - Your amazing website is live!
                    </p>

                    {websiteData.days_until_expiry <= 10 &&
                        websiteData.days_until_expiry > 0 && (
                            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-8 max-w-md mx-auto">
                                <p>
                                    Your subscription expires in{" "}
                                    {websiteData.days_until_expiry} days.
                                </p>
                                <a
                                    href="https://folify.site/dashboard"
                                    className="font-bold underline mt-2 inline-block"
                                >
                                    Renew Now
                                </a>
                            </div>
                        )}

                    <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl mx-auto">
                        <h2 className="text-3xl font-semibold text-gray-800 mb-4">
                            This is your website!
                        </h2>
                        <p className="text-gray-600 mb-6">
                            This is a demo website created with Folify. In a
                            real scenario, you would build your website using
                            our drag-and-drop builder.
                        </p>
                        <div className="bg-gray-100 p-4 rounded">
                            <p className="text-sm text-gray-500">
                                Subdomain: {websiteData.subdomain}.folify.site
                                <br />
                                Status: Active{" "}
                                {websiteData.days_until_expiry > 0 &&
                                    `(Expires in ${websiteData.days_until_expiry} days)`}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
