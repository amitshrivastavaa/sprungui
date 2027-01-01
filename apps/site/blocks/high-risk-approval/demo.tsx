import { HighRiskApproval } from './HighRiskApproval';

export default function Demo() {
  return (
    <HighRiskApproval
      agent="Data Loader"
      action="DROP TABLE customers_old;"
      confirmWord="customers_old"
      changes={[
        { text: '48,210 rows leave the production database.', permanent: true },
        { text: 'The nightly export stops including them.' },
      ]}
      alternative={{ label: 'Rename the table and drop it in 30 days', description: 'Frees the name now, and anyone can bring the rows back until 21 January.' }}
      onAllow={() => {}}
      onDeny={() => {}}
      onAlternative={() => {}}
    />
  );
}
