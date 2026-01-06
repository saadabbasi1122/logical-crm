import React from "react";
import { MdErrorOutline } from "react-icons/md";

const Unauthorized = () => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-50 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <MdErrorOutline className="h-16 w-16 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-gray-800">
          Unauthorized Access
        </h1>
        <p className="text-gray-600">
          Sorry, you do not have permission to access this page. If you believe
          this is an error, please contact your administrator
        </p>
        <div>
          <a
            href="/"
            className="inline-block px-6 py-2 mt-4 text-sm font-medium text-white bg-primary hover:bg-primary/80 rounded-md transition"
          >
            Go Back Home
          </a>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
