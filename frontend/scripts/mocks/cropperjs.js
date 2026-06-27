class MockCropper {
  constructor() {
    console.log("   [Cropper] Instance created");
  }
  destroy() {}
  getCroppedCanvas() {
    return {
      getContext: () => ({
        drawImage: () => {},
      }),
      toDataURL: () => "data:image/png;base64,mock_cropped_avatar",
    };
  }
  getData() { return { scaleX: 1, scaleY: 1 }; }
  setAspectRatio() {}
  rotate() {}
  scaleX() {}
  scaleY() {}
}
module.exports = MockCropper;
