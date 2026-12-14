import CandidateForm from './Form';

export default function Create({ categories, periods, fakultas = [], prodis = [] }) {
    return (
        <CandidateForm
            categories={categories}
            periods={periods}
            fakultas={fakultas}
            prodis={prodis}
        />
    );
}
