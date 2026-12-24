window.THIZ_CONFIG = {
  name: "THIZ Speedtest",

  servers: [
    {
      id: "home",
      name: "THIZ Home • OpenWrt",
      location: "Home network",
      url: "https://api-speedtest.thiz.in/",
      type: "home"
    }

    // Add verified external LibreSpeed servers here later.
  ],

  defaultServer: "home",
  downloadTime: 15,
  uploadTime: 15,
  pingCount: 10
};
