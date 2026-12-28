import { Modal } from "./LocationPickerModal";
export default function VideoRoomModal({ id, close }) {
  const url = "https://meet.jit.si/tutorly-" + id;
  return (
    <Modal title="Online class" close={close} wide>
      <iframe
        title="Jitsi Meet classroom"
        src={url}
        allow="camera; microphone; display-capture; autoplay; fullscreen"
        allowFullScreen
        className="w-full h-[68vh] rounded-xl"
      />
      <a href={url} target="_blank" rel="noreferrer">
        Open in Jitsi ↗
      </a>
    </Modal>
  );
}
