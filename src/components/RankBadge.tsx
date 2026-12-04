import styles from "./RankBadge.module.css";

type Props = {
  rank: number;
};

export default function RankBadge({ rank }: Props) {
  return (
    <div className={styles.rankBadge} data-fp-rank>
      Rank <span>#{rank}</span>
    </div>
  );
}
