/** Text whose hyphenated words stay in one piece: "1-year" is never split over two lines. */
export const Whole = ({ text }: { text: string }) =>
  text.split(/(\S+-\S+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
