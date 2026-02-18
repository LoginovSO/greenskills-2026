import styles from "./PublicLayout.module.css";
import ClientNav from "../components/ClientNav";
// import MainFooter from "../components/MainFooter";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <div className={styles.header}>
        <ClientNav />
      </div>
      <main className={styles.main}>{children}</main>
      {/*<MainFooter />*/}
    </div>
  );
}
