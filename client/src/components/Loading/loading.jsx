import style from "./loading.module.css";

export default function Loading({ text }) {
  return (
    <div role="status" className={style.loading}>
      <div className={style.spinner} aria-hidden="true" />
      {text}
    </div>
  );
}
