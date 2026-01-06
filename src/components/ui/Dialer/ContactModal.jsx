// src/components/dialer/ContactModal.jsx
import React, { useState, useEffect } from "react";
import { X, Search, Phone, User } from "lucide-react";
import { useDialer } from "../../../hooks/useDialer";

const ContactModal = ({
  setContactlistOpen,
  makeCall1,
  addortransfer,
  TransferCall,
}) => {
  const { state } = useDialer();
  const [selectedValue, setSelectedValue] = useState(null);
  const [searchVal, setSearchVal] = useState("");
  const [member, setMember] = useState([]);

  // Mock data - replace with your actual contact data
  const mockContacts = [
    { _id: "1", first_name: "John", last_name: "Doe", endpointNumber: "1001" },
    {
      _id: "2",
      first_name: "Jane",
      last_name: "Smith",
      endpointNumber: "1002",
    },
    {
      _id: "3",
      first_name: "Bob",
      last_name: "Johnson",
      endpointNumber: "1003",
    },
    {
      _id: "4",
      first_name: "Alice",
      last_name: "Brown",
      endpointNumber: "1004",
    },
  ];

  useEffect(() => {
    setMember(mockContacts);
  }, []);

  const filterName = (e) => {
    const values = e.target.value;
    setSearchVal(values.replace(/[^0-9]/g, ""));

    setMember((state) => {
      return mockContacts.filter((val) => {
        const allData = `${val.first_name} ${val.last_name} ${val.endpointNumber}`;
        return allData.toLowerCase().includes(values.toLowerCase());
      });
    });
  };

  const makeCall = () => {
    const number = selectedValue?.endpointNumber;

    if (addortransfer === "add") {
      if (number) {
        makeCall1(number);
        setContactlistOpen(false);
        setSearchVal("");
      }
    } else {
      TransferCall(number);
      setContactlistOpen(false);
      setSearchVal("");
    }
  };

  const closeModal = () => {
    setContactlistOpen(false);
    setSearchVal("");
    setSelectedValue(null);
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl p-6 w-96 max-h-[500px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
          {addortransfer === "add" ? "Add Call" : "Transfer Call"}
        </h3>
        <button
          onClick={closeModal}
          className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search Input */}
      <div className="relative mb-4">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Search contacts or enter number"
          value={searchVal}
          onChange={filterName}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Contact List */}
      <div className="flex-1 overflow-y-auto mb-4 min-h-[200px]">
        {/* Direct number entry */}
        {searchVal.length !== 0 && (
          <div
            className={`flex items-center p-3 rounded-lg border-2 transition-all cursor-pointer mb-2 ${
              selectedValue?._id === "new"
                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            }`}
            onClick={() =>
              setSelectedValue({
                endpointNumber: searchVal,
                first_name: "Direct",
                last_name: "Number",
                _id: "new",
              })
            }
          >
            <div className="w-10 h-10 bg-gray-500 rounded-full flex items-center justify-center text-white font-semibold">
              <Phone className="w-5 h-5" />
            </div>
            <div className="ml-3 flex-1">
              <p className="font-medium text-gray-800 dark:text-white">
                Call {searchVal}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Direct number
              </p>
            </div>
            <div className="ml-3">
              <input
                type="radio"
                checked={selectedValue?._id === "new"}
                onChange={() => {}}
                className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {/* Contact List */}
        {member.map((contact) => (
          <div
            key={contact._id}
            className={`flex items-center p-3 rounded-lg border-2 transition-all cursor-pointer mb-2 ${
              selectedValue?._id === contact._id
                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            }`}
            onClick={() => setSelectedValue(contact)}
          >
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
              {contact.first_name[0].toUpperCase()}
            </div>
            <div className="ml-3 flex-1">
              <p className="font-medium text-gray-800 dark:text-white">
                {contact.first_name} {contact.last_name}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {contact.endpointNumber}
              </p>
            </div>
            <div className="ml-3">
              <input
                type="radio"
                checked={selectedValue?._id === contact._id}
                onChange={() => {}}
                className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
            </div>
          </div>
        ))}

        {/* No contacts found */}
        {member.length === 0 && searchVal.length === 0 && (
          <div className="text-center py-8">
            <User className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">
              No contacts found
            </p>
          </div>
        )}
      </div>

      {/* Action Button */}
      <button
        onClick={makeCall}
        disabled={!selectedValue}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-all ${
          selectedValue
            ? "bg-blue-500 hover:bg-blue-600 text-white transform hover:scale-105"
            : "bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
        }`}
      >
        {addortransfer === "add" ? "Add Call" : "Transfer Call"}
      </button>
    </div>
  );
};

export default ContactModal;
