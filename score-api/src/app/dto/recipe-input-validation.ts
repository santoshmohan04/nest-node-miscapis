import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'recipeIngredients', async: false })
export class RecipeIngredientsConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return Array.isArray(value) && value.every((ingredient: unknown) => {
      if (typeof ingredient === 'string') return ingredient.trim().length > 0;
      if (!ingredient || typeof ingredient !== 'object' || Array.isArray(ingredient)) return false;
      const item = ingredient as Record<string, unknown>;
      return Object.keys(item).every((key) => ['name', 'quantity', 'unit'].includes(key)) &&
        typeof item.name === 'string' && item.name.trim().length > 0 &&
        typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity >= 0 &&
        typeof item.unit === 'string' && item.unit.trim().length > 0;
    });
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be an array of non-empty strings or ingredients with name, quantity and unit`;
  }
}

@ValidatorConstraint({ name: 'recipeInstructions', async: false })
export class RecipeInstructionsConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' || (Array.isArray(value) && value.every((item) => typeof item === 'string'));
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a string or an array of strings`;
  }
}
