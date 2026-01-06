import Cookies from "js-cookie";

export const getSipConfiguration = () => {
  const user = JSON.parse(localStorage.getItem("user"));
  const settings = JSON.parse(localStorage.getItem("global_settings"));
  const user_extension = user?.user?.dialer_user_info?.extension;
  const domainName = settings?.value?.domain;
  const sip_password = user?.user?.dialer_user_info?.extension_password;
  const callerId = user_extension;
  return {
    user_extension,
    domainName,
    sip_password,
    callerId: callerId ? callerId.toString() : "",
    websocketUrl: "wss://pbx1.ecommcube.com:7443",
  };
};

export const getCallOptions = () => ({
  mediaConstraints: { audio: true, video: false },
  sessionTimersExpires: 60,
  pcConfig: {
    iceServers: [
      {
        urls: ["stun:stun.l.google.com:19302"],
      },
    ],
    iceTransportPolicy: "all",
    rtcpMuxPolicy: "require",
    iceTimeout: 5000,
  },
  extraHeaders: [`X-Call-Type: "audio" `],
});
