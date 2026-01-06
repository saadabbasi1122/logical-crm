import React, { useState, useEffect } from "react";
import StatsCards from "./parts/StatsCards";
import ConversationList from "./parts/ConversationList";
import ChatThread from "./parts/ChatThread";
import ContactInfo from "./parts/ContactInfo";
import PageHeader from "../../components/PageHeader";
import { MessageSquareMore } from "lucide-react";

export default function Communications() {
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [selectedConversationId, setSelectedConversationId] = useState(null);

  useEffect(() => {
    const mainContent = document.querySelector("main");
    if (mainContent) {
      mainContent.scrollTop = 0;
    }
    window.scrollTo(0, 0);
  }, []);

  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation);
    setSelectedConversationId(conversation.id);
  };
  return (
    <div className="p-4 md:p-6 space-y-4">
      <PageHeader
        isAllowed={false}
        showRefresh={false}
        title={
          <span className="flex items-center gap-2">
            <MessageSquareMore className="w-6 h-6" /> Communications
          </span>
        }
      />
      <div className=" p-3">
        <h1 className="text-xl">My DIDs</h1>
      </div>

      <StatsCards />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-3 h-full">
          <ConversationList
            onSelectConversation={handleSelectConversation}
            selectedConversationId={selectedConversationId}
          />
        </div>
        <div className="lg:col-span-7 flex flex-col gap-4 h-full">
          <ChatThread selectedConversation={selectedConversation} />
        </div>
        <div className="lg:col-span-2 h-full">
          <ContactInfo selectedConversation={selectedConversation} />
        </div>
      </div>
    </div>
  );
}
