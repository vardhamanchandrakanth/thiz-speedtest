
const $ = id => document.getElementById(id);

const config = window.THIZ_CONFIG;
const select = $("server");

let test = null;
let running = false;

if (!config || !Array.isArray(config.servers)) {
  $("message").textContent = "Speedtest configuration could not load.";
  throw new Error("THIZ_CONFIG is missing or invalid.");
}

// Populate available servers
config.servers.forEach(server => {
  const option = document.createElement("option");
  option.value = server.id;
  option.textContent = server.name;
  select.appendChild(option);
});

select.value = config.defaultServer;

function selectedServer() {
  return config.servers.find(s => s.id === select.value);
}

// Display Mbps or Gbps
function formatSpeed(value) {
  const n = Number(value) || 0;

  if (n >= 1000) {
    return {
      value: (n / 1000).toFixed(2),
      unit: "Gbps"
    };
  }

  return {
    value: n.toFixed(2),
    unit: "Mbps"
  };
}

function showSpeed(value) {
  const formatted = formatSpeed(value);
  $("speed").textContent = formatted.value;
  $("unit").textContent = formatted.unit;
}

function reset() {
  ["download", "upload", "ping", "jitter"].forEach(id => {
    $(id).textContent = "—";
  });

  showSpeed(0);
}

function finishTest(message, phase = "ERROR") {
  running = false;
  $("start").disabled = false;
  $("start").textContent = "GO";
  $("phase").textContent = phase;
  $("message").textContent = message;
}

function startTest() {
  if (running) return;

  if (typeof Speedtest === "undefined") {
    $("message").textContent = "Speedtest engine could not load.";
    return;
  }

  const server = selectedServer();

  if (!server || !server.url) {
    $("message").textContent = "No test server configured.";
    return;
  }

  reset();

  running = true;
  $("start").disabled = true;
  $("start").textContent = "TESTING";
  $("phase").textContent = "SELECTING SERVER";
  $("message").textContent = "Connecting to " + server.name;

  try {
    test = new Speedtest();

    test.setParameter("time_auto", true);
    test.setParameter("time_dl_max", config.downloadTime || 15);
    test.setParameter("time_ul_max", config.uploadTime || 15);
    test.setParameter("count_ping", config.pingCount || 10);

    // Receive live test results
    test.onupdate = data => {
      if (data.testState === 1) {
        $("phase").textContent = "DOWNLOAD";
      } else if (data.testState === 2) {
        $("phase").textContent = "PING";
      } else if (data.testState === 3) {
        $("phase").textContent = "UPLOAD";
      }

      if (data.dlStatus !== undefined) {
        $("download").textContent =
          Number(data.dlStatus).toFixed(2);

        showSpeed(data.dlStatus);
      }

      if (data.ulStatus !== undefined) {
        $("upload").textContent =
          Number(data.ulStatus).toFixed(2);

        showSpeed(data.ulStatus);
      }

      if (data.pingStatus !== undefined) {
        $("ping").textContent =
          Number(data.pingStatus).toFixed(1);
      }

      if (data.jitterStatus !== undefined) {
        $("jitter").textContent =
          Number(data.jitterStatus).toFixed(1);
      }
    };

    test.onend = aborted => {
      finishTest(
        aborted ? "Test stopped." : "Speed test completed.",
        aborted ? "STOPPED" : "COMPLETE"
      );
    };

    // Configure LibreSpeed Go server
    test.addTestPoint({
      name: server.name,
      server: server.url,
      dlURL: "garbage",
      ulURL: "empty",
      pingURL: "empty",
      getIpURL: "getIP"
    });

    // Select the available server before starting
    test.selectServer(bestServer => {
      if (!running) return;

      if (!bestServer) {
        finishTest(
          "Unable to reach the test server. Check API and CORS.",
          "SERVER ERROR"
        );
        return;
      }

      $("phase").textContent = "STARTING";
      $("message").textContent = "Testing " + server.name;

      try {
        test.start();
      } catch (error) {
        finishTest(
          "Could not start test: " + error.message
        );
      }
    });

  } catch (error) {
    finishTest("Error: " + error.message);
  }
}

// Start button
$("start").addEventListener("click", startTest);

// Server selection
select.addEventListener("change", () => {
  const server = selectedServer();

  $("serverInfo").textContent = server
    ? server.location + " • " + server.url
    : "No server selected";
});

// Initial server information
const initialServer = selectedServer();

$("serverInfo").textContent = initialServer
  ? initialServer.location + " • " + initialServer.url
  : "No server selected";
