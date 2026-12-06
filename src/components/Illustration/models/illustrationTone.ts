import {SemanticType, createSemanticTypeMap} from '@/utils/SemanticType'

export const illustrationToneMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary',
  [SemanticType.SECONDARY]: 'tone-description',
  [SemanticType.NEGATIVE]: 'tone-negative',
  [SemanticType.POSITIVE]: 'tone-positive',
  [SemanticType.WARNING]: 'tone-warning',
  [SemanticType.INFO]: 'tone-info',
}, type => `tone-${ type }`)
