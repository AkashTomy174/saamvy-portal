import pTuna from '../assets/p-tuna.jpg'
import pAyakoora from '../assets/p-ayakoora.jpg'
import pLobster from '../assets/p-lobster.jpg'
import pMass from '../assets/p-mass.jpg'

const BY_KEY = { tuna: pTuna, ayakoora: pAyakoora, lobster: pLobster, mass: pMass }
// An uploaded photo wins; the four starting products fall back to the design's artwork.
export const productImage = (p) => p.image || (p.key ? BY_KEY[p.key] : null)
