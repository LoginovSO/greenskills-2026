import React from "react";
import styles from "./RunningCat.module.css"; // Создадим этот файл чуть ниже

const RunningCat = () => {
  return (
    <div className={styles.catContainer}>
      <div className={styles.cat}>
        {/* Тело */}
        <div className={styles.body}></div>
        {/* Голова */}
        <div className={styles.head}>
          {/* Уши */}
          <div className={`${styles.ear} ${styles.earLeft}`}></div>
          <div className={`${styles.ear} ${styles.earRight}`}></div>
          {/* Мордочка */}
          <div className={styles.face}>
            {/* Глаза */}
            <div className={`${styles.eye} ${styles.eyeLeft}`}>
              <div className={styles.pupil}></div>
            </div>
            <div className={`${styles.eye} ${styles.eyeRight}`}>
              <div className={styles.pupil}></div>
            </div>
            {/* Нос */}
            <div className={styles.nose}></div>
            {/* Усы (опционально) */}
            <div className={styles.whiskers}></div>
          </div>
        </div>
        {/* Лапы (передняя и задняя) */}
        <div className={`${styles.paw} ${styles.pawFront}`}></div>
        <div className={`${styles.paw} ${styles.pawBack}`}></div>
        {/* Хвост */}
        <div className={styles.tail}></div>
      </div>
    </div>
  );
};

export default RunningCat;
