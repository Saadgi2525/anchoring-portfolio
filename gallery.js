const photoButtons = Array.from(document.querySelectorAll(".gallery button"));
const viewer = document.querySelector("#photo-viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = document.querySelector("#photo-caption");
const photoPosition = document.querySelector("#photo-position");
const closePhoto = document.querySelector("#close-photo");
let currentPhoto = 0;

function showPhoto(index) {
  currentPhoto = (index + photoButtons.length) % photoButtons.length;
  const button = photoButtons[currentPhoto];
  const image = button.querySelector("img");
  viewerImage.src = image.currentSrc || image.src;
  viewerImage.alt = image.alt;
  const position = `${currentPhoto + 1} of ${photoButtons.length}`;
  photoPosition.textContent = position;
  viewerCaption.textContent = `${position}. ${image.alt}`;
}

photoButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    showPhoto(index);
    viewer.showModal();
    closePhoto.focus();
  });
});

closePhoto.addEventListener("click", () => viewer.close());
document.querySelector("#previous-photo").addEventListener("click", () => showPhoto(currentPhoto - 1));
document.querySelector("#next-photo").addEventListener("click", () => showPhoto(currentPhoto + 1));
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    showPhoto(currentPhoto + (event.key === "ArrowLeft" ? -1 : 1));
  }
});

const portfolioVideos = document.querySelectorAll(".video-player video");
portfolioVideos.forEach((video) => {
  const playButton = video.parentElement.querySelector(".video-play");
  playButton.hidden = false;

  function showControls() {
    const hadFocus = document.activeElement === playButton;
    video.controls = true;
    playButton.hidden = true;
    if (hadFocus) video.focus({ preventScroll: true });
  }

  playButton.addEventListener("click", () => {
    video.play().catch(showControls);
  });

  video.addEventListener("play", () => {
    showControls();
    portfolioVideos.forEach((otherVideo) => {
      if (otherVideo !== video) otherVideo.pause();
    });
  });
});
