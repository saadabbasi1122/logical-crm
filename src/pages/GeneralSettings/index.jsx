import React, { useState, useEffect } from "react";
import { useDarkMode } from "../../lib/useDarkMode";
import MUIDataTable from "../../components/DataTable/muigrid";
import CustomSelect from "../../components/ui/CustomSelect";
import { ChevronDown, ChevronUp, Save, Edit } from "lucide-react";

const GeneralSettings = () => {
  const [isDarkMode] = useDarkMode();

  // Collapsible sections state
  const [collapsedSections, setCollapsedSections] = useState({
    generalSettings: false,
    additionalInfo: false,
    events: false,
    callConfig: false,
    twilioConfig: false,
    emailConfig: false,
    googleApi: false,
  });

  // General Settings form data
  const [generalSettings, setGeneralSettings] = useState({
    companyName: "",
    senderIdentity: "",
    notificationEmail: "",
    bccEmail: "",
    companyUrl: "",
    companyAddress: "",
    officeNumber: "",
    antiTheftEmail: "",
    agentLogoutSession: "",
    doingBusinessAs: "",
    changePasswordDays: "",
    qaEmail: "",
    maximumNDofU: "",
    manualCallingThrough: "",
    recordingUrl: "",
  });

  // Additional Information form data
  const [additionalInfo, setAdditionalInfo] = useState({
    cardNumber: "",
    ccExpireMonth: "",
    ccExpireYear: "",
    cvv: "",
    zipCode: "",
  });

  // Call Configuration form data
  const [callConfig, setCallConfig] = useState({
    url: "",
    key: "",
    status: "",
    token: "",
  });

  // Twilio Configuration form data
  const [twilioConfig, setTwilioConfig] = useState({
    twilioSid: "",
    status: "",
    twilioAuthToken: "",
    twilioForm: "",
  });

  // Email Configuration form data
  const [emailConfig, setEmailConfig] = useState({
    emailService: "Send Grid", // Default to Send Grid
    userName: "",
    password: "",
  });

  // Google API Key form data
  const [googleApi, setGoogleApi] = useState({
    key: "",
  });

  // Events data
  const [events, setEvents] = useState([
    {
      id: 1,
      sr: 1,
      eventName: "Notify New Web Query 3",
      eventAlias: "notify_new_web_query_3",
      smsType: "Twilio",
      smsParticipants: ["+918090514140", "+918765488125"],
      emailParticipants: [
        "sameer@interbitsolutions.com",
        "vishnu@interbitsolutions.com",
        "pratham@interbitsolutions.com",
      ],
    },
  ]);

  // Dropdown options
  const agentLogoutSessionOptions = [
    { value: "15", label: "15 minutes" },
    { value: "30", label: "30 minutes" },
    { value: "60", label: "1 hour" },
    { value: "120", label: "2 hours" },
  ];

  const statusOptions = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  const smsTypeOptions = [
    { value: "twilio", label: "Twilio" },
    { value: "other", label: "Other" },
  ];

  // Events table columns
  const eventsColumns = [
    {
      field: "sr",
      headerName: "#",
      width: 60,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "action",
      headerName: "Action",
      width: 100,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: () => (
        <button className="text-primary hover:text-white bg-primary/20 hover:bg-primary cursor-pointer rounded-md p-1">
          <Edit size={16} />
        </button>
      ),
    },
    {
      field: "eventName",
      headerName: "Event Name",
      width: 200,
      sortable: false,
      headerAlign: "start",
      align: "left",
    },
    {
      field: "eventAlias",
      headerName: "Event Alias",
      width: 200,
      sortable: false,
      headerAlign: "start",
      align: "left",
    },
    {
      field: "smsType",
      headerName: "SMS Type",
      width: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "smsParticipants",
      headerName: "SMS Participants",
      width: 200,
      sortable: false,
      headerAlign: "start",
      align: "left",
      renderCell: (params) => (
        <div className="text-sm leading-5 whitespace-normal break-words">
          {params.value.map((phone, index) => (
            <div key={index} className="mb-0.5">{`${index + 1}. ${phone}`}</div>
          ))}
        </div>
      ),
    },
    {
      field: "emailParticipants",
      headerName: "Email Participants",
      flex: 1,
      minWidth: 300,
      sortable: false,
      headerAlign: "start",
      align: "left",
      renderCell: (params) => (
        <div className="text-sm leading-5 whitespace-normal break-words">
          {params.value.map((email, index) => (
            <div key={index} className="mb-0.5">{`${index + 1}. ${email}`}</div>
          ))}
        </div>
      ),
    },
  ];

  const toggleSection = (section) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleInputChange = (section, field, value) => {
    if (section === "generalSettings") {
      setGeneralSettings((prev) => ({ ...prev, [field]: value }));
    } else if (section === "additionalInfo") {
      setAdditionalInfo((prev) => ({ ...prev, [field]: value }));
    } else if (section === "callConfig") {
      setCallConfig((prev) => ({ ...prev, [field]: value }));
    } else if (section === "twilioConfig") {
      setTwilioConfig((prev) => ({ ...prev, [field]: value }));
    } else if (section === "emailConfig") {
      setEmailConfig((prev) => ({ ...prev, [field]: value }));
    } else if (section === "googleApi") {
      setGoogleApi((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleSave = (section) => {
    console.log(`Saving ${section}...`, {
      generalSettings,
      additionalInfo,
      callConfig,
      twilioConfig,
      emailConfig,
      googleApi,
    });
  };

  const renderInputField = (
    section,
    field,
    placeholder,
    type = "text",
    options = null
  ) => {
    if (options) {
      return (
        <CustomSelect
          name={field}
          options={options}
          valueProp="value"
          labelProp="label"
          value={section[field]}
          onChange={(value) => handleInputChange(section, field, value)}
          defaultOption={placeholder}
        />
      );
    }

    return (
      <input
        name={field}
        placeholder={placeholder}
        type={type}
        value={section[field]}
        onChange={(e) => handleInputChange(section, field, e.target.value)}
        className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
      />
    );
  };

  return (
    <div
      className={`min-h-screen ${isDarkMode ? "bg-gray-900" : "bg-gray-100"}`}
    >
      <div className="p-6">
        <h1
          className={`text-2xl font-bold mb-6 ${
            isDarkMode ? "text-white" : "text-gray-800"
          }`}
        >
          General Settings
        </h1>

        {/* General Settings Section */}
        <div
          className={`rounded-lg p-6 mb-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <div
            className="flex items-center justify-between cursor-pointer mb-4"
            onClick={() => toggleSection("generalSettings")}
          >
            <h2
              className={`text-lg font-semibold ${
                isDarkMode ? "text-white" : "text-gray-800"
              }`}
            >
              General Settings
            </h2>
            {collapsedSections.generalSettings ? (
              <ChevronDown size={20} />
            ) : (
              <ChevronUp size={20} />
            )}
          </div>

          {!collapsedSections.generalSettings && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
                {renderInputField(
                  generalSettings,
                  "companyName",
                  "Company Name"
                )}
                {renderInputField(
                  generalSettings,
                  "senderIdentity",
                  "Sender Identity"
                )}
                {renderInputField(
                  generalSettings,
                  "notificationEmail",
                  "Notification Email",
                  "email"
                )}
                {renderInputField(
                  generalSettings,
                  "bccEmail",
                  "BCC Email",
                  "email"
                )}
                {renderInputField(
                  generalSettings,
                  "companyUrl",
                  "Company URL",
                  "url"
                )}
                {renderInputField(
                  generalSettings,
                  "companyAddress",
                  "Company Address"
                )}

                {renderInputField(
                  generalSettings,
                  "officeNumber",
                  "Office Number"
                )}
                {renderInputField(
                  generalSettings,
                  "antiTheftEmail",
                  "Anti Theft Email",
                  "email"
                )}
                {renderInputField(
                  generalSettings,
                  "agentLogoutSession",
                  "Agent Logout Session",
                  "text",
                  agentLogoutSessionOptions
                )}
                {renderInputField(
                  generalSettings,
                  "doingBusinessAs",
                  "Doing Business As"
                )}
                {renderInputField(
                  generalSettings,
                  "changePasswordDays",
                  "Change Password Days"
                )}
                {renderInputField(
                  generalSettings,
                  "qaEmail",
                  "QA Email",
                  "email"
                )}

                {renderInputField(
                  generalSettings,
                  "maximumNDofU",
                  "Maximum ND of U..."
                )}
                {renderInputField(
                  generalSettings,
                  "manualCallingThrough",
                  "Manual Calling Through"
                )}
                {renderInputField(
                  generalSettings,
                  "recordingUrl",
                  "Recording URL",
                  "url"
                )}
              </div>

              <button
                onClick={() => handleSave("generalSettings")}
                className="bg-primary hover:bg-primary/80 cursor-pointer text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
              >
                <Save size={16} />
                Save
              </button>
            </>
          )}
        </div>

        {/* Additional Information Section */}
        <div
          className={`rounded-lg p-6 mb-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <div
            className="flex items-center justify-between cursor-pointer mb-4"
            onClick={() => toggleSection("additionalInfo")}
          >
            <h2
              className={`text-lg font-semibold ${
                isDarkMode ? "text-white" : "text-gray-800"
              }`}
            >
              Additional Information
            </h2>
            {collapsedSections.additionalInfo ? (
              <ChevronDown size={20} />
            ) : (
              <ChevronUp size={20} />
            )}
          </div>

          {!collapsedSections.additionalInfo && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                {renderInputField(additionalInfo, "cardNumber", "Card Number")}
                {renderInputField(
                  additionalInfo,
                  "ccExpireMonth",
                  "CC Expire Month"
                )}
                {renderInputField(
                  additionalInfo,
                  "ccExpireYear",
                  "CC Expire Year"
                )}
                {renderInputField(additionalInfo, "cvv", "CVV")}
                {renderInputField(additionalInfo, "zipCode", "Zip Code")}
              </div>

              <button
                onClick={() => handleSave("additionalInfo")}
                className="bg-primary hover:bg-primary/80 cursor-pointer text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
              >
                <Save size={16} />
                Save
              </button>
            </>
          )}
        </div>

        {/* Events Section */}
        <div
          className={`rounded-lg p-6 mb-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <div
            className="flex items-center justify-between cursor-pointer mb-4"
            onClick={() => toggleSection("events")}
          >
            <h2
              className={`text-lg font-semibold ${
                isDarkMode ? "text-white" : "text-gray-800"
              }`}
            >
              Events
            </h2>
            {collapsedSections.events ? (
              <ChevronDown size={20} />
            ) : (
              <ChevronUp size={20} />
            )}
          </div>

          {!collapsedSections.events && (
            <>
              <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 mb-6">
                <MUIDataTable
                  items={events}
                  columnDefs={eventsColumns}
                  pagination="No"
                  searchable="No"
                  disableColumnMenu="No"
                  height="auto"
                  displayCount="No"
                  showCount="No"
                  hideFooter={true}
                  gridOptions={() => 110}
                  hideTopPageSelector={"Yes"}
                  hidePageSelector={"Yes"}
                />
              </div>

              <button
                onClick={() => handleSave("events")}
                className="bg-primary hover:bg-primary/80 cursor-pointer text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
              >
                <Save size={16} />
                Save
              </button>
            </>
          )}
        </div>

        {/* Call Configuration and Twilio Configuration Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Call Configuration Section */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <div
              className="flex items-center justify-between cursor-pointer mb-4"
              onClick={() => toggleSection("callConfig")}
            >
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Call Configuration
              </h2>
              {collapsedSections.callConfig ? (
                <ChevronDown size={20} />
              ) : (
                <ChevronUp size={20} />
              )}
            </div>

            {!collapsedSections.callConfig && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                  {renderInputField(callConfig, "url", "URL", "url")}
                  {renderInputField(callConfig, "key", "Key")}
                  {renderInputField(
                    callConfig,
                    "status",
                    "Status",
                    "text",
                    statusOptions
                  )}
                  {renderInputField(callConfig, "token", "Token")}
                </div>

                <button
                  onClick={() => handleSave("callConfig")}
                  className="bg-primary hover:bg-primary/80  text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
                >
                  <Save size={16} />
                  Validate & Save Credentials
                </button>
              </>
            )}
          </div>

          {/* Twilio Configuration Section */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <div
              className="flex items-center justify-between cursor-pointer mb-4"
              onClick={() => toggleSection("twilioConfig")}
            >
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Twilio Configuration
              </h2>
              {collapsedSections.twilioConfig ? (
                <ChevronDown size={20} />
              ) : (
                <ChevronUp size={20} />
              )}
            </div>

            {!collapsedSections.twilioConfig && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                  {renderInputField(twilioConfig, "twilioSid", "Twilio Sid")}
                  {renderInputField(
                    twilioConfig,
                    "status",
                    "Status",
                    "text",
                    statusOptions
                  )}
                  {renderInputField(
                    twilioConfig,
                    "twilioAuthToken",
                    "Twilio Auth Token"
                  )}
                  {renderInputField(twilioConfig, "twilioForm", "Twilio Form")}
                </div>

                <button
                  onClick={() => handleSave("twilioConfig")}
                  className="bg-primary hover:bg-primary/80 cursor-pointer  text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
                >
                  <Save size={16} />
                  Validate & Save Credentials
                </button>
              </>
            )}
          </div>
        </div>

        {/* Email Configuration and Google API Key Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Email Configuration Section */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <div
              className="flex items-center justify-between cursor-pointer mb-4"
              onClick={() => toggleSection("emailConfig")}
            >
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Email Configuration
              </h2>
              {collapsedSections.emailConfig ? (
                <ChevronDown size={20} />
              ) : (
                <ChevronUp size={20} />
              )}
            </div>

            {!collapsedSections.emailConfig && (
              <>
                <div className="mb-4">
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="emailService"
                        value="Send Grid"
                        checked={emailConfig.emailService === "Send Grid"}
                        onChange={(e) =>
                          handleInputChange(
                            "emailConfig",
                            "emailService",
                            e.target.value
                          )
                        }
                        className="mr-2"
                      />
                      <span
                        className={isDarkMode ? "text-white" : "text-gray-800"}
                      >
                        Send Grid
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="emailService"
                        value="SMTP"
                        checked={emailConfig.emailService === "SMTP"}
                        onChange={(e) =>
                          handleInputChange(
                            "emailConfig",
                            "emailService",
                            e.target.value
                          )
                        }
                        className="mr-2"
                      />
                      <span
                        className={isDarkMode ? "text-white" : "text-gray-800"}
                      >
                        SMTP
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  {renderInputField(emailConfig, "userName", "User Name")}
                  {renderInputField(
                    emailConfig,
                    "password",
                    "Password",
                    "password"
                  )}
                </div>

                <button
                  onClick={() => handleSave("emailConfig")}
                  className="bg-primary hover:bg-primary/80 cursor-pointer text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
                >
                  <Save size={16} />
                  Validate & Save Credentials
                </button>
              </>
            )}
          </div>

          {/* Google API Key Section */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <div
              className="flex items-center justify-between cursor-pointer mb-4"
              onClick={() => toggleSection("googleApi")}
            >
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Google API Key
              </h2>
              {collapsedSections.googleApi ? (
                <ChevronDown size={20} />
              ) : (
                <ChevronUp size={20} />
              )}
            </div>

            {!collapsedSections.googleApi && (
              <>
                <div className="grid grid-cols-1 gap-4 mb-6">
                  {renderInputField(googleApi, "key", "Key")}
                </div>

                <button
                  onClick={() => handleSave("googleApi")}
                  className="bg-primary hover:bg-primary/80 cursor-pointer text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
                >
                  <Save size={16} />
                  Save
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralSettings;
