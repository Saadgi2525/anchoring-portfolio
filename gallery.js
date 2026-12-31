const viewer = document.querySelector("#photo-viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = viewer.querySelector("p");
const closePhoto = document.querySelector("#close-photo");

document.querySelectorAll(".gallery button").forEach((button) => {
  button.addEventListener("click", () => {
    const image = button.querySelector("img");
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = button.closest("figure").querySelector("figcaption").textContent;
    viewer.showModal();
  });
});

closePhoto.addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});

const portfolioVideos = Array.from(document.querySelectorAll("video"));
portfolioVideos.forEach((video) => {
  video.addEventListener("play", () => {
    portfolioVideos.forEach((otherVideo) => {
      if (otherVideo !== video) otherVideo.pause();
    });
  });
});
