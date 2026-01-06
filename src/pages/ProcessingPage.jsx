const ProcessingPage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50 relative">
      {/* Background image with overlay */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1556740772-1a741367b93e?q=80&w=3270&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')",
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <div className="absolute inset-0 bg-[#1C1C1C]/40 backdrop-blur-sm"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-xl shadow-xl overflow-hidden backdrop-blur-md bg-white/95">
          <div className="p-8">
            <section className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-800 mb-3 text-center">
                  Processing...
                </h3>
                <p className="text-sm text-gray-600 mb-4 text-center">
                  Please wait while we process your request.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProcessingPage;