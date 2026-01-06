import React, { useState, useRef, useEffect } from "react";

export default function ChatThread({ selectedConversation }) {
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeTab, setActiveTab] = useState("sms");
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState([
    {
      id: 1,
      me: false,
      text: "Hey we haven't seen eachother in like 2 weeks",
      time: "9:46 PM",
    },
    {
      id: 2,
      me: true,
      text: "Hey we haven't seen eachother in like 2 weeks",
      time: "9:46 PM",
    },
    {
      id: 3,
      me: false,
      text: "I am send car number and details, For services",
      time: "9:47 PM",
      image: true,
    },
  ]);
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  }, [messageText]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".relative")) {
        setShowEmojiPicker(false);
        setShowTemplatePicker(false);
        setShowQuickReplies(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = () => {
    if (
      (!messageText.trim() && attachments.length === 0) ||
      !selectedConversation
    )
      return;

    const newMessage = {
      id: messages.length + 1,
      me: true,
      text: messageText.trim(),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      type: activeTab,
      isInternal: isInternalComment,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessageText("");
    setAttachments([]);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMessageText("");
  };

  const handleClearMessage = () => {
    setMessageText("");
    setAttachments([]);
  };

  const getCharacterCount = () => {
    return messageText.length;
  };

  const getSegmentCount = () => {
    return Math.ceil(messageText.length / 160);
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    setAttachments((prev) => [...prev, ...files]);
  };

  const handleRemoveAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEmojiSelect = (emoji) => {
    setMessageText((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  // Template handler
  const handleTemplateSelect = (template) => {
    setMessageText((prev) => prev + template);
    setShowTemplatePicker(false);
  };

  const handleQuickReply = (reply) => {
    setMessageText((prev) => prev + reply);
    setShowQuickReplies(false);
  };

  const commonEmojis = [
    "😀",
    "😊",
    "😂",
    "😍",
    "🤔",
    "👍",
    "👎",
    "❤️",
    "🎉",
    "😢",
    "😡",
    "😴",
    "😎",
    "🤗",
    "😘",
    "🥰",
    "😋",
    "🤩",
    "😇",
    "🤪",
    "😜",
    "🤨",
    "😏",
    "🙄",
  ];

  const messageTemplates = [
    "Thank you for contacting us!",
    "How can I help you today?",
    "I'll get back to you shortly.",
    "Is there anything else I can assist you with?",
    "Have a great day!",
    "Please let me know if you need any clarification.",
  ];

  const quickReplies = [
    "Yes",
    "No",
    "Thank you",
    "Please",
    "OK",
    "Sure",
    "Maybe",
    "Later",
  ];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-full flex flex-col">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="font-semibold">
          {selectedConversation?.name || "Select a conversation"}
        </div>
        <button
          className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 flex items-center gap-1 transition-colors"
          onClick={() => {
            setMessages([]);
            setMessageText("");
            setActiveTab("sms");
            setIsInternalComment(false);
          }}
        >
          <span className="bg-gray-900 hover:bg-gray-700 rounded-full text-white p-1 w-5 h-5 flex items-center justify-center text-lg mr-4 transition-colors">
            ×
          </span>
          Close Conversation
        </button>
      </div>
      <div className="p-4 space-y-4 flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-800 max-h-[calc(100vh-300px)]">
        <div className="text-center text-xs text-gray-500">
          08 September 11:23 am
        </div>
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            <svg
              className="w-12 h-12 mx-auto mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="text-sm">No messages yet. Start a conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.me ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${
                    m.me
                      ? m.isInternal
                        ? "bg-blue-100 dark:bg-blue-900 border border-blue-200 dark:border-blue-700"
                        : "bg-gray-100 dark:bg-gray-700"
                      : "bg-white border border-gray-200 dark:bg-gray-800 dark:border-gray-700"
                  }`}
                >
                  {m.isInternal && (
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-1">
                      Internal Comment
                    </div>
                  )}
                  <div>{m.text}</div>
                  {m.image && (
                    <div
                      className="mt-2 w-48 h-28 bg-gray-200 dark:bg-gray-700 rounded cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => {
                        setSelectedImage("/348s.jpg");
                        setShowImageModal(true);
                      }}
                    >
                      <img
                        src="/348s.jpg"
                        alt="Car details"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                  )}
                  <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-2">
                    <span>{m.time}</span>
                    {m.type && (
                      <span className="px-1 py-0.5 bg-gray-200 dark:bg-gray-600 rounded text-[9px] uppercase">
                        {m.type}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Composer Section */}
      <div className="border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 text-sm bg-gray-100 border-b border-gray-200 dark:border-gray-700 pb-2 mb-2 p-3">
          <button
            className={`font-semibold transition-colors ${
              activeTab === "sms"
                ? "text-primary border-b-2 border-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
            onClick={() => handleTabChange("sms")}
          >
            SMS
          </button>
          <button
            className={`font-semibold transition-colors ${
              activeTab === "whatsapp"
                ? "text-primary border-b-2 border-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
            onClick={() => handleTabChange("whatsapp")}
          >
            WhatsApp
          </button>
          <button
            className={`font-semibold transition-colors ${
              activeTab === "email"
                ? "text-primary border-b-2 border-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
            onClick={() => handleTabChange("email")}
          >
            Email
          </button>
          <div className="ml-auto flex items-center gap-2">
            <label className="flex items-center gap-2 text-gray-600 font-semibold cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={isInternalComment}
                onChange={(e) => setIsInternalComment(e.target.checked)}
                className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
              />
              Internal Comment
            </label>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-200 border-t-0 dark:border-gray-700 rounded-lg p-3 ">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-2 text-sm">
            <div className=" flex items-center flex-wrap sm:flex-nowrap gap-2 lg:gap-6 w-full sm:w-auto ">
              <div className="text-xs text-gray-500 mb-1">From:</div>
              <div className=" text-xs lg:text-normal h-9 rounded-full bg-gray-100 px-2 flex items-center text-gray-500 w-full sm:w-auto">
                <span>No Number Available</span>
              </div>
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
            <div className=" flex items-center flex-wrap sm:flex-nowrap gap-2 lg:gap-6 w-full sm:w-auto ">
              <div className="text-xs text-gray-500 mb-1">To:</div>
              <div className=" text-xs lg:text-normal h-9 rounded-full bg-gray-100 px-2 flex items-center text-gray-500 w-full sm:w-auto">
                <span>
                  {selectedConversation?.phone || "No Number Available"}
                </span>
              </div>
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
          <div className="mt-3">
            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {attachments.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-2 py-1 text-xs"
                  >
                    <span className="truncate max-w-20">{file.name}</span>
                    <button
                      onClick={() => handleRemoveAttachment(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              ref={textareaRef}
              className="w-full min-h-[4rem] max-h-24 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-primary focus:border-primary"
              placeholder={
                isInternalComment
                  ? "Add internal comment..."
                  : `Type your ${activeTab} message...`
              }
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={!selectedConversation}
            />
          </div>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1 sm:gap-2 lg:gap-3 text-gray-500 text-sm relative flex-wrap">
              {/* File Upload Button */}
              <div className="relative">
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                />
                <button
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded transition-colors"
                  title="Attach files"
                  onClick={() => {
                    setShowEmojiPicker(false);
                    setShowTemplatePicker(false);
                    setShowQuickReplies(false);
                  }}
                >
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </button>
              </div>

              {/* Link Button */}
              <button
                className="p-1.5 sm:p-2 hover:bg-gray-100 rounded transition-colors"
                title="Add link"
                onClick={() => {
                  setShowEmojiPicker(false);
                  setShowTemplatePicker(false);
                  setShowQuickReplies(false);
                  const url = prompt("Enter URL:");
                  if (url) {
                    setMessageText((prev) => prev + url);
                  }
                }}
              >
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                  />
                </svg>
              </button>

              {/* Emoji Button */}
              <div className="relative">
                <button
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded transition-colors"
                  title="Add emoji"
                  onClick={() => {
                    setShowEmojiPicker(!showEmojiPicker);
                    setShowTemplatePicker(false);
                    setShowQuickReplies(false);
                  }}
                >
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </button>

                {/* Emoji Picker */}
                {showEmojiPicker && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 z-50 w-64 sm:w-80">
                    <div className="grid grid-cols-6 gap-2 sm:gap-3">
                      {commonEmojis.map((emoji, index) => (
                        <button
                          key={index}
                          onClick={() => handleEmojiSelect(emoji)}
                          className="  h-6 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-xl leading-none"
                          style={{ fontSize: "20px", lineHeight: "1" }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Template Button */}
              <div className="relative">
                <button
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded transition-colors"
                  title="Message templates"
                  onClick={() => {
                    setShowTemplatePicker(!showTemplatePicker);
                    setShowEmojiPicker(false);
                    setShowQuickReplies(false);
                  }}
                >
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                    />
                  </svg>
                </button>

                {/* Template Picker */}
                {showTemplatePicker && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-64">
                    <div className="space-y-1">
                      {messageTemplates.map((template, index) => (
                        <button
                          key={index}
                          onClick={() => handleTemplateSelect(template)}
                          className="w-full text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-sm"
                        >
                          {template}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Reply Button */}
              <div className="relative">
                <button
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded transition-colors"
                  title="Quick replies"
                  onClick={() => {
                    setShowQuickReplies(!showQuickReplies);
                    setShowEmojiPicker(false);
                    setShowTemplatePicker(false);
                  }}
                >
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </button>

                {/* Quick Replies */}
                {showQuickReplies && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-64 sm:w-80">
                    <div className="flex flex-wrap gap-1 sm:gap-2">
                      {quickReplies.map((reply, index) => (
                        <button
                          key={index}
                          onClick={() => handleQuickReply(reply + " ")}
                          className="px-2 py-1 bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 dark:hover:bg-blue-800 rounded text-xs font-medium transition-colors text-blue-800 dark:text-blue-200 whitespace-nowrap"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <span className="text-xs text-gray-500 order-2 sm:order-1">
                Char:{getCharacterCount()}, Segs:{getSegmentCount()}
              </span>
              <div className="flex items-center gap-2 order-1 sm:order-2">
                <button
                  className="px-2 sm:px-3 py-1.5 sm:py-2 rounded bg-gray-100 text-gray-700 text-xs sm:text-sm hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none min-w-[60px]"
                  onClick={handleClearMessage}
                  disabled={!messageText.trim() && attachments.length === 0}
                >
                  Clear
                </button>
                <button
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded text-xs sm:text-sm flex items-center gap-1 transition-colors flex-1 sm:flex-none min-w-[70px] ${
                    (messageText.trim() || attachments.length > 0) &&
                    selectedConversation
                      ? "bg-primary text-white hover:bg-primary/90"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  }`}
                  onClick={handleSendMessage}
                  disabled={
                    (!messageText.trim() && attachments.length === 0) ||
                    !selectedConversation
                  }
                >
                  <span className="hidden sm:inline">Send</span>
                  <span className="sm:hidden">Send</span>
                  <svg
                    className="w-3 sm:w-4 h-3 sm:h-4 rotate-45"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Image Modal - Full Screen */}
      {showImageModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50"
          onClick={() => setShowImageModal(false)}
        >
          <div className="relative w-full h-full flex items-center justify-center p-4">
            {/* Close Button */}
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-4 right-4 z-10 text-white hover:text-gray-300 bg-black bg-opacity-50 rounded-full p-2"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Image */}
            <img
              src={selectedImage}
              alt="Full size preview"
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
