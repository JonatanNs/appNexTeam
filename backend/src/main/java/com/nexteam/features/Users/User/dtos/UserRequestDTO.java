package com.nexteam.features.Users.User.dtos;

import com.nexteam.features.Users.Address.dtos.AddressRequestDTO;
import com.nexteam.features.Users.Role.dtos.RoleResponseDTO;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.Set;

/**
 * Classe 'UserRequestDTO' en charge de transmettre les informations nécessaires
 * à la création ou à la modification d'un utilisateur.
 *
 * <p>Le prénom et le nom n'acceptent que des lettres (accents compris), des espaces,
 * des tirets et des apostrophes. Ils doivent commencer par une lettre.</p>
 *
 * @author jnsualu2026
 * @since 2026-08-27
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserRequestDTO {

    private static final String NAME_REGEX = "^\\p{L}[\\p{L} '’-]*$";

    @NotBlank(message = "Le prénom est obligatoire.")
    @Size(max = 100, message = "Le prénom ne peut pas dépasser 100 caractères.")
    @Pattern(regexp = NAME_REGEX, message = "Le prénom ne peut contenir que des lettres, espaces, tirets et apostrophes.")
    private String firstname;

    @NotBlank(message = "Le nom est obligatoire.")
    @Size(max = 100, message = "Le nom ne peut pas dépasser 100 caractères.")
    @Pattern(regexp = NAME_REGEX, message = "Le nom ne peut contenir que des lettres, espaces, tirets et apostrophes.")
    private String lastname;

    /**
     * Ignoré à la création (généré automatiquement), utilisé lors de la modification.
     */
    @Email(message = "L'adresse email n'est pas valide.")
    @Size(max = 150, message = "L'email ne peut pas dépasser 150 caractères.")
    private String email;

    /**
     * Obligatoire à la création (vérifié dans le service), ignoré lors de la modification.
     */
    @Size(min = 12, message = "Le mot de passe doit contenir au moins 12 caractères.")
    private String password;

    private Set<RoleResponseDTO> roles;

    @Valid
    private AddressRequestDTO address;
}
