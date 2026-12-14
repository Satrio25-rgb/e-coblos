import CandidateForm from './Form';

export default function Edit({ candidate, categories, periods, fakultas = [], prodis = [] }) {
    return (
        <CandidateForm
            candidate={candidate}
            categories={categories}
            periods={periods}
            fakultas={fakultas}
            prodis={prodis}
        />
    );
}
