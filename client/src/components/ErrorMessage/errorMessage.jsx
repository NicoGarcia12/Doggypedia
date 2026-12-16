import style from "./errorMessage.module.css";

export default function ErrorMessage({ text }) {
  return (
    <div role="alert" className={style.errorMessage}>
      {text}
    </div>
  );
}
