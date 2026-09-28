import CandidateForm from './Form';

export default function Edit({ candidate, categories, periods }) {
    return <CandidateForm candidate={candidate} categories={categories} periods={periods} />;
}
