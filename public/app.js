const form = document.querySelector("#chat-form");
const assistantColumn =
  document.querySelector(".assistant-column");
const input = document.querySelector("#message-input");
const sendButton = document.querySelector("#send-button");
const newArtworkButton =
  document.querySelector("#new-artwork-button");

const chatLog = document.querySelector("#chat-log");
const statusText = document.querySelector("#status-text");

const artworkInput = document.querySelector("#artwork-input");
const visitorImage = document.querySelector("#visitor-image");
const uploadFileName =
  document.querySelector("#upload-file-name");
const uploadStatus =
  document.querySelector("#upload-status");

const sampleButton = document.querySelector("#sample-button");

const guideAvatar = document.querySelector("#guide-avatar");
const avatarStateText =
  document.querySelector("#avatar-state-text");
const profileMode =
  document.querySelector("#profile-mode");
const profileFocus =
  document.querySelector("#profile-focus");

const answerBubble = document.querySelector("#answer-bubble");
const confidenceBadge =
  document.querySelector("#confidence-badge");

const followUpButton =
  document.querySelector("#follow-up-button");

const quizPanel =
  document.querySelector("#quiz-panel");
const quizIntro =
  document.querySelector("#quiz-intro");
const quizStartButton =
  document.querySelector("#quiz-start-button");
const quizForm =
  document.querySelector("#quiz-form");
const quizFeedback =
  document.querySelector("#quiz-feedback");

const canonicalImage =
  document.querySelector("#canonical-image");

const emptyRecord =
  document.querySelector("#empty-record");

const artifactTitle =
  document.querySelector("#artifact-title");

const artifactMeta =
  document.querySelector("#artifact-meta");

const hotspotLayer =
  document.querySelector("#hotspot-layer");

const confettiLayer =
  document.querySelector("#confetti-layer");

const promptChips =
  document.querySelectorAll(".prompt-chip");


let previousResponseId = null;
let visitorImageDataUrl = null;
let currentArtifactId = null;
let currentArtifact = null;
let sampleIndex = 0;
let quizStarted = false;
let quizCompleted = false;

const viewedArtifactIds =
  new Set();


const samplePhotos = [
  {
    url:
      "images/visitor-samples/" +
      "sample-koons-play-doh.png",
    alt: "Sample visitor photo of Play-Doh",
    fileName: "Sample photo: Play-Doh"
  },
  {
    url:
      "images/visitor-samples/" +
      "sample-dekooning-the-wave.png",
    alt: "Sample visitor photo of The Wave",
    fileName: "Sample photo: The Wave"
  },
  {
    url:
      "images/visitor-samples/" +
      "sample-nick-cave-soundsuit.png",
    alt: "Sample visitor photo of Soundsuit",
    fileName: "Sample photo: Soundsuit"
  }
];


const avatarImages = {
  welcoming:
    "images/avatar-user-welcome.png",

  curious:
    "images/avatar-user-thinking.png",

  uncertain:
    "images/avatar-user-uncertain.png"
};


const avatarStateLabels = {
  welcoming:
    "Ready to explore",

  curious:
    "Reading the visual clues",

  uncertain:
    "Let's verify this carefully"
};


const quizQuestions = [
  {
    id: "quiz-koons",
    artifactId: "artifact-koons-play-doh",
    question:
      "What makes Jeff Koons's Play-Doh surprising?",
    options: [
      {
        id: "aluminum",
        text:
          "It looks soft but is made from painted aluminum.",
        correct: true
      },
      {
        id: "real-clay",
        text:
          "It is made from real modeling clay.",
        correct: false
      },
      {
        id: "tabletop",
        text:
          "It is a small tabletop sculpture.",
        correct: false
      }
    ]
  },
  {
    id: "quiz-wave",
    artifactId: "artifact-dekooning-the-wave",
    question:
      "Which detail helps identify de Kooning's The Wave?",
    options: [
      {
        id: "red-pink-turquoise",
        text:
          "A red oval and a pink rectangle on a turquoise field.",
        correct: true
      },
      {
        id: "city-photo",
        text:
          "A black-and-white photograph of a city.",
        correct: false
      },
      {
        id: "real-ocean",
        text:
          "A single realistic ocean wave.",
        correct: false
      }
    ]
  },
  {
    id: "quiz-soundsuit",
    artifactId: "artifact-nick-cave-soundsuit",
    question:
      "What is one key idea behind Nick Cave's Soundsuit?",
    options: [
      {
        id: "conceal-body",
        text:
          "It transforms and conceals the body through layered textile patterns.",
        correct: true
      },
      {
        id: "ordinary-clothing",
        text:
          "It is designed as ordinary everyday clothing.",
        correct: false
      },
      {
        id: "no-color",
        text:
          "It removes all color and decoration.",
        correct: false
      }
    ]
  }
];


function addMessage(role, text) {
  const message =
    document.createElement("article");

  message.className =
    `message ${
      role === "user"
        ? "user-message"
        : "assistant-message"
    }`;

  message.textContent = text;

  chatLog.append(message);
  chatLog.scrollTop =
    chatLog.scrollHeight;
}


function setLoading(isLoading) {
  input.disabled = isLoading;
  sendButton.disabled = isLoading;
  artworkInput.disabled = isLoading;
  sampleButton.disabled = isLoading;

  if (newArtworkButton) {
    newArtworkButton.disabled = isLoading;
  }

  followUpButton.disabled =
    isLoading ||
    !followUpButton.dataset.question;

  sendButton.textContent =
    isLoading
      ? "Looking…"
      : "Ask Mira";

  if (isLoading) {
    if (profileMode) {
      profileMode.textContent =
        "Looking";
    }
  }
}


function resizeImage(
  file,
  maxDimension = 1280,
  quality = 0.84
) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(
        new Error(
          "The image could not be read."
        )
      );
    };

    reader.onload = () => {
      const image = new Image();

      image.onerror = () => {
        reject(
          new Error(
            "Unsupported image."
          )
        );
      };

      image.onload = () => {
        const scale = Math.min(
          1,
          maxDimension /
            Math.max(
              image.naturalWidth,
              image.naturalHeight
            )
        );

        const canvas =
          document.createElement("canvas");

        canvas.width =
          Math.round(
            image.naturalWidth * scale
          );

        canvas.height =
          Math.round(
            image.naturalHeight * scale
          );

        canvas
          .getContext("2d")
          .drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
          );

        resolve(
          canvas.toDataURL(
            "image/jpeg",
            quality
          )
        );
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}


function resetConversation() {
  previousResponseId = null;
  currentArtifactId = null;
  currentArtifact = null;

  chatLog.replaceChildren();
  hotspotLayer.replaceChildren();

  canonicalImage.hidden = true;
  canonicalImage.removeAttribute("src");

  emptyRecord.hidden = false;

  artifactTitle.textContent =
    "Waiting for a match";

  artifactMeta.textContent =
    "Upload a visitor photo and ask Mira what it is.";

  guideAvatar.src =
    avatarImages.welcoming;

  guideAvatar.alt =
    "Mira in a welcoming state";

  avatarStateText.textContent =
    avatarStateLabels.welcoming;

  assistantColumn.dataset.state =
    "welcoming";

  if (profileMode) {
    profileMode.textContent =
      "Ready";
  }

  if (profileFocus) {
    profileFocus.textContent =
      "Awaiting match";
  }

  answerBubble.textContent =
    "Ask me about the visitor photo.";

  if (confidenceBadge) {
    confidenceBadge.className =
      "confidence medium";

    confidenceBadge.textContent =
      "Medium confidence";
  }

  followUpButton.textContent =
    "A follow-up question will appear here.";

  followUpButton.dataset.question = "";
  followUpButton.disabled = true;
}


function updateQuizAvailability() {
  const hasSeenAll =
    quizQuestions.every(
      (question) =>
        viewedArtifactIds.has(
          question.artifactId
        )
    );

  if (!quizPanel) return;

  quizPanel.hidden = !hasSeenAll;

  if (
    hasSeenAll &&
    !quizStarted &&
    quizFeedback
  ) {
    quizFeedback.textContent =
      "";
  }
}


function renderQuiz() {
  if (!quizForm) return;

  const fragment =
    document.createDocumentFragment();

  quizQuestions.forEach(
    (question, questionIndex) => {
      const fieldset =
        document.createElement("fieldset");

      fieldset.className =
        "quiz-question";

      const legend =
        document.createElement("legend");

      legend.textContent =
        `${questionIndex + 1}. ` +
        question.question;

      fieldset.append(legend);

      question.options.forEach(
        (option) => {
          const label =
            document.createElement("label");

          label.className =
            "quiz-option";

          const inputControl =
            document.createElement("input");

          inputControl.type = "radio";
          inputControl.name =
            question.id;
          inputControl.value =
            option.id;

          label.append(
            inputControl,
            document.createTextNode(
              option.text
            )
          );

          fieldset.append(label);
        }
      );

      fragment.append(fieldset);
    }
  );

  const submitButton =
    document.createElement("button");

  submitButton.className =
    "quiz-submit-button";

  submitButton.type =
    "submit";

  submitButton.textContent =
    "Check answers";

  fragment.append(submitButton);

  quizForm.replaceChildren(
    fragment
  );
}


function closeQuiz() {
  if (quizPanel) {
    quizPanel.hidden = true;
  }
}


function startQuiz() {
  quizStarted = true;

  if (quizIntro) {
    quizIntro.hidden = true;
  }

  if (quizForm) {
    quizForm.hidden = false;
  }

  if (quizFeedback) {
    quizFeedback.textContent =
      "";
  }

  renderQuiz();
}


function evaluateQuiz() {
  if (!quizForm || !quizFeedback) return;

  if (quizCompleted) {
    closeQuiz();
    return;
  }

  let answeredCount = 0;
  let correctCount = 0;

  quizQuestions.forEach(
    (question) => {
      const selected =
        quizForm.querySelector(
          `input[name="${question.id}"]:checked`
        );

      if (!selected) return;

      answeredCount += 1;

      const correctOption =
        question.options.find(
          (option) => option.correct
        );

      if (
        selected.value ===
        correctOption?.id
      ) {
        correctCount += 1;
      }
    }
  );

  if (
    answeredCount <
    quizQuestions.length
  ) {
    quizFeedback.textContent =
      "Choose one answer for each question.";

    return;
  }

  if (
    correctCount ===
    quizQuestions.length
  ) {
    quizCompleted = true;

    quizFeedback.textContent =
      "Nice looking. You noticed 3/3 key details.";

    quizForm
      .querySelectorAll("input")
      .forEach(
        (inputControl) => {
          inputControl.disabled = true;
        }
      );

    const submitButton =
      quizForm.querySelector(
        ".quiz-submit-button"
      );

    if (submitButton) {
      submitButton.textContent =
        "Close quiz";

      submitButton.classList.add(
        "quiz-close-button"
      );
    }

    showConfetti();

    return;
  }

  quizFeedback.textContent =
    `Nice try - you noticed ${correctCount}/` +
    `${quizQuestions.length} key details. ` +
    "Take another look at the artworks and try again.";
}


function setVisitorImage(
  dataUrl,
  altText,
  fileName = "Uploaded image",
  showUploadStatus = true
) {
  visitorImageDataUrl = dataUrl;
  visitorImage.src = dataUrl;
  visitorImage.alt = altText;

  uploadFileName.textContent =
    fileName;

  if (uploadStatus && showUploadStatus) {
    uploadStatus.textContent =
      `Image uploaded: ${fileName}`;
  }

  resetConversation();

  addMessage(
    "assistant",
    "Photo ready. Ask what it is or what you should notice."
  );
}


artworkInput.addEventListener(
  "change",
  async () => {
    const file =
      artworkInput.files?.[0];

    if (!file) return;

    try {
      statusText.textContent =
        "Preparing image…";

      if (uploadStatus) {
        uploadStatus.textContent =
          "Preparing image…";
      }

      const dataUrl =
        await resizeImage(file);

      setVisitorImage(
        dataUrl,
        file.name,
        file.name
      );

      statusText.textContent = "";
      input.focus();
    } catch (error) {
      statusText.textContent =
        error.message;

      if (uploadStatus) {
        uploadStatus.textContent =
          "Image upload failed.";
      }
    }
  }
);


sampleButton.addEventListener(
  "click",
  async () => {
    sampleIndex =
      (sampleIndex + 1) %
      samplePhotos.length;

    const sample =
      samplePhotos[sampleIndex];

    const response =
      await fetch(sample.url);

    const blob =
      await response.blob();

    const reader =
      new FileReader();

    reader.onload = () => {
      setVisitorImage(
        reader.result,
        sample.alt,
        sample.fileName,
        true
      );
    };

    reader.readAsDataURL(blob);
  }
);


function renderArtifact(
  artifact,
  selectedHotspotId
) {
  currentArtifact = artifact;
  currentArtifactId =
    artifact?.id || null;

  hotspotLayer.replaceChildren();

  if (!artifact) {
    canonicalImage.hidden = true;
    emptyRecord.hidden = false;

    artifactTitle.textContent =
      "No approved match";

    artifactMeta.textContent =
      "Mira could not confidently match this photo to the museum database.";

    if (profileFocus) {
      profileFocus.textContent =
        "No approved match";
    }

    return;
  }

  viewedArtifactIds.add(
    artifact.id
  );

  updateQuizAvailability();

  emptyRecord.hidden = true;
  canonicalImage.hidden = false;

  canonicalImage.src =
    artifact.canonicalImage;

  canonicalImage.alt =
    artifact.title;

  artifactTitle.textContent =
    artifact.title;

  artifactMeta.textContent =
    `${artifact.creator} · ` +
    `${artifact.date} · ` +
    `${artifact.medium}`;

  const selectedHotspot =
    artifact.hotspots.find(
      (spot) => spot.id === selectedHotspotId
    );

  if (profileFocus) {
    profileFocus.textContent =
      selectedHotspot?.label ||
      artifact.title;
  }

  artifact.hotspots.forEach(
    (spot, index) => {
      const button =
        document.createElement("button");

      button.type = "button";

      button.className =
        `hotspot ${
          spot.id === selectedHotspotId
            ? "active"
            : ""
        }`;

      button.style.left =
        `${spot.xPercent}%`;

      button.style.top =
        `${spot.yPercent}%`;

      button.setAttribute(
        "aria-label",
        spot.label
      );

      button.innerHTML =
        `<span>${index + 1}</span>` +
        `<em>${spot.label}</em>`;

      button.addEventListener(
        "click",
        () => {
          input.value =
            `Why is the ` +
            `${spot.label.toLowerCase()} ` +
            `important?`;

          input.focus();
        }
      );

      hotspotLayer.append(button);
    }
  );
}


function renderResponse(data) {
  const result =
    data.structured;

  const state =
    avatarImages[result.avatarState]
      ? result.avatarState
      : "welcoming";

  guideAvatar.src =
    avatarImages[state];

  guideAvatar.alt =
    `Mira in a ${state} state`;

  avatarStateText.textContent =
    avatarStateLabels[state];

  assistantColumn.dataset.state =
    state;

  if (profileMode) {
    profileMode.textContent =
      state === "uncertain"
        ? "Cautious"
        : state === "curious"
          ? "Investigating"
          : "Guiding";
  }

  answerBubble.textContent =
    result.answer;

  if (confidenceBadge) {
    confidenceBadge.className =
      `confidence ${result.matchConfidence}`;

    confidenceBadge.textContent =
      `${result.matchConfidence[0]
        .toUpperCase() +
        result.matchConfidence.slice(1)
      } confidence`;
  }

  const question =
    result.followUp?.trim() || "";

  followUpButton.textContent =
    question ||
    "No follow-up question.";

  followUpButton.dataset.question =
    question;

  followUpButton.disabled =
    !question;

  renderArtifact(
    data.matchedArtifact,
    result.focusId
  );

  if (
    result.effect === "confetti"
  ) {
    showConfetti();
  }
}


function showConfetti() {
  const colors = [
    "#f4c84a",
    "#d85e4d",
    "#3b8877",
    "#6387bd",
    "#8d66a5"
  ];

  const fragment =
    document.createDocumentFragment();

  for (
    let index = 0;
    index < 50;
    index += 1
  ) {
    const piece =
      document.createElement("span");

    piece.className =
      "confetti-piece";

    piece.style.left =
      `${Math.random() * 100}%`;

    piece.style.background =
      colors[index % colors.length];

    piece.style.setProperty(
      "--duration",
      `${2.2 + Math.random() * 1.8}s`
    );

    piece.style.setProperty(
      "--drift",
      `${-150 + Math.random() * 300}px`
    );

    fragment.append(piece);
  }

  confettiLayer.replaceChildren(
    fragment
  );

  setTimeout(
    () =>
      confettiLayer.replaceChildren(),
    4500
  );
}


form.addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const message =
      input.value.trim();

    if (!message) return;

    if (!visitorImageDataUrl) {
      statusText.textContent =
        "Upload or select a visitor photo first.";

      return;
    }

    statusText.textContent = "";

    addMessage(
      "user",
      message
    );

    input.value = "";
    setLoading(true);

    try {
      const response =
        await fetch(
          "/api/chat",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json"
            },

            body: JSON.stringify({
              message,
              previousResponseId,
              currentArtifactId,

              imageDataUrl:
                previousResponseId
                  ? null
                  : visitorImageDataUrl
            })
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
          "Request failed."
        );
      }

      previousResponseId =
        data.responseId;

      renderResponse(data);

      addMessage(
        "assistant",
        data.structured.answer
      );
    } catch (error) {
      statusText.textContent =
        error.message;

      addMessage(
        "assistant",
        "Sorry, I could not respond. Please try again."
      );
    } finally {
      setLoading(false);
      input.focus();
    }
  }
);


promptChips.forEach(
  (button) => {
    button.addEventListener(
      "click",
      () => {
        input.value =
          button.textContent.trim();

        input.focus();
      }
    );
  }
);


followUpButton.addEventListener(
  "click",
  () => {
    const question =
      followUpButton.dataset.question;

    if (!question) return;

    input.value = question;
    form.requestSubmit();
  }
);


if (quizStartButton) {
  quizStartButton.addEventListener(
    "click",
    startQuiz
  );
}


if (quizForm) {
  quizForm.addEventListener(
    "submit",
    (event) => {
      event.preventDefault();
      evaluateQuiz();
    }
  );
}


if (newArtworkButton) {
  newArtworkButton.addEventListener(
    "click",
    () => {
      visitorImageDataUrl = null;
      artworkInput.value = "";

      visitorImage.src =
        samplePhotos[0].url;

      visitorImage.alt =
        samplePhotos[0].alt;

      uploadFileName.textContent =
        "No new image selected";

      resetConversation();

      addMessage(
        "assistant",
        "Upload a visitor photo to begin."
      );
    }
  );
}


input.addEventListener(
  "keydown",
  (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      form.requestSubmit();
    }
  }
);


async function loadInitialSample() {
  const response =
    await fetch(
      samplePhotos[0].url
    );

  const blob =
    await response.blob();

  const reader =
    new FileReader();

  reader.onload = () => {
    setVisitorImage(
      reader.result,
      samplePhotos[0].alt,
      samplePhotos[0].fileName,
      false
    );
  };

  reader.readAsDataURL(blob);
}


loadInitialSample();
