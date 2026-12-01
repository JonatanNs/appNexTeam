package com.nexteam.features.Users.User;

import com.nexteam.exceptions.AlreadyExistException;
import com.nexteam.exceptions.NotFoundException;
import com.nexteam.features.Users.Address.Address;
import com.nexteam.features.Users.Address.AddressService;
import com.nexteam.features.Users.Address.dtos.AddressRequestDTO;
import com.nexteam.features.Users.Role.Role;
import com.nexteam.features.Users.Role.RoleService;
import com.nexteam.features.Users.Role.dtos.RoleRequestDTO;
import com.nexteam.features.Users.User.dtos.UserRequestDTO;
import com.nexteam.features.Users.User.dtos.UserResponseDTO;
import com.nexteam.features.Users.User.dtos.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.Locale;
import java.util.UUID;

/**
 * Classe 'UserService' en charge de la logique métier pour la gestion des utilisateurs.
 *
 * @author jnsualu2026
 * @since 2026-06-19
 */
@RequiredArgsConstructor
@Service
public class UserService {

    private static final String EMAIL_DOMAIN = "@nexteam.com";

    private final UserRepository userRepository;

    //    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
//    private static final SecureRandom RANDOM = new SecureRandom();
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final AddressService addressService;
    private final RoleService roleService;


    public Page<UserResponseDTO> getUsers(Pageable pageable) {
        Page<User> users = userRepository.findAll(pageable);
        return users.map(userMapper::userToResponseDTO);
    }

    /**
     * @throws NotFoundException si aucun utilisateur ne correspond à cet UUID
     */
    public UserResponseDTO getUser(UUID publicId) {

        User user = userRepository.findByPublicId(publicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));

        return userMapper.userToResponseDTO(user);
    }

    /**
     * @throws NotFoundException si aucun utilisateur ne correspond à cet email
     */
    public UserResponseDTO getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));

        return userMapper.userToResponseDTO(user);
    }

    /**
     * Génère l'email professionnel au format {@code prenom.nom@nexteam.com}.
     * Exemple : "Émilie", "Le Gall" → {@code emilie.le-gall@nexteam.com}.
     *
     * @throws IllegalArgumentException si le prénom ou le nom ne contient aucun caractère exploitable.
     */
    static String generateEmail(String firstname, String lastname) {
        String first = toEmailPart(firstname);
        String last = toEmailPart(lastname);

        if (first.isEmpty() || last.isEmpty()) {
            throw new IllegalArgumentException("Impossible de générer un email à partir du prénom et du nom fournis.");
        }
        return first + "." + last + EMAIL_DOMAIN;
    }

    /**
     * Normalise un prénom ou un nom pour l'utiliser dans un email :
     * minuscules, accents et apostrophes retirés, espaces et tirets remplacés par un seul tiret,
     * tout autre caractère supprimé.
     */
    private static String toEmailPart(String value) {
        if (value == null) {
            return "";
        }
        String ascii = Normalizer.normalize(value.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace("œ", "oe")
                .replace("æ", "ae")
                .replace("ß", "ss");

        return ascii
                .replaceAll("['’]", "")
                .replaceAll("[\\s-]+", "-")
                .replaceAll("[^a-z0-9-]", "")
                .replaceAll("-{2,}", "-")
                .replaceAll("^-|-$", "");
    }

    /**
     * @throws NotFoundException 'Utilisateur non trouvé.'
     */
    @Transactional
    public void deleteUser(UUID publicId) {
        userRepository.findByPublicId(publicId).orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));
        userRepository.deleteByPublicId(publicId);
    }

    /**
     *
     * Méthode en charge d'activer un utilisateur
     *
     * @param publicId l'UUID public d'un utilisateur
     * @throws NotFoundException 'Utilisateur non trouvé.'
     */
    @Transactional
    public void activateUser(UUID publicId) {
        User user = userRepository.findByPublicId(publicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));
        user.setActive(true);
    }

    /**
     * Méthode en charge de désactiver un utilisateur
     * @param publicId l'UUID public d'un utilisateur
     * @throws NotFoundException 'Utilisateur non trouvé.'
     */
    @Transactional
    public void deactivateUser(UUID publicId) {
        User user = userRepository.findByPublicId(publicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));
        user.setActive(false);
    }

    public Page<UserResponseDTO> searchUsers(String name, Pageable pageable) {
        Page<User> users = userRepository.search(name, pageable);
        return users.map(userMapper::userToResponseDTO);
    }

    public UserResponseDTO addAddress(UUID userPublicId, AddressRequestDTO addressRequestDTO) {

        User user = userRepository.findByPublicId(userPublicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur introuvable"));

        Address address = addressService.createAddress(addressRequestDTO);

        user.setAddress(address);

        return userMapper.userToResponseDTO(userRepository.save(user));
    }

    /**
     * Méthode en charge de supprimer l'adresse d'un utilisateur qui elle devient null si l'id de l'adresse est trouvé.
     * @param userPublicId l'UUID public d'un utilisateur
     * @throws NotFoundException 'Utilisateur introuvable'
     * @throws NotFoundException 'Aucune address répertorié.'
     */
    @Transactional
    public void deleteAddress(UUID userPublicId) {

        User user = userRepository.findByPublicId(userPublicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur introuvable"));

        Address address = user.getAddress();

        if (address != null) {
            user.setAddress(null);
            addressService.deleteAddress(address.getPublicId());
            userRepository.save(user);
        } else{
            throw new NotFoundException("Aucune address répertorié.");
        }
    }

    /**
     * Récupère les utilisateurs associés à un rôle donné de manière paginée.
     *
     * <p>Vérifie d'abord que le rôle demandé existe, puis recherche
     * les utilisateurs possédant ce rôle, indépendamment de la casse.</p>
     *
     * @param nameRole nom du rôle recherché
     * @param pageable paramètres de pagination et de tri
     * @return une page contenant les utilisateurs possédant le rôle spécifié
     */
    public Page<UserResponseDTO> getUsersByRoles(String nameRole, Pageable pageable) {
        roleService.getRoleByName(nameRole);

        return userRepository.findByRoles_NameIgnoreCase(nameRole, pageable)
                .map(userMapper::userToResponseDTO);
    }

    /**
     * Met en forme un prénom ou un nom : espaces superflus retirés et majuscule
     * au début de chaque partie (après un espace, un tiret ou une apostrophe).
     * Exemple : "jean-PIERRE" → "Jean-Pierre", "o'neil" → "O'Neil".
     */
    static String formatName(String value) {
        String lower = value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
        StringBuilder result = new StringBuilder(lower.length());
        boolean capitalizeNext = true;

        for (char c : lower.toCharArray()) {
            result.append(capitalizeNext ? Character.toUpperCase(c) : c);
            capitalizeNext = c == ' ' || c == '-' || c == '\'' || c == '’';
        }
        return result.toString();
    }

    /**
     * Met à jour un utilisateur existant.
     * Vérifie si l'utilisateur existe avant de procéder à la mise à jour.
     *
     * @param publicId       l'UUID public d'un utilisateur
     * @param userRequestDTO les informations nécéssaire pour modifier l'utilisateur.
     * @return l'utilisateur mis à jour
     * @throws AlreadyExistException si email est déjà associé à un compte.
     */
    public UserResponseDTO updateUser(UUID publicId, UserRequestDTO userRequestDTO) {

        User existingUser = userRepository.findByPublicId(publicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur non trouvé."));

        userRepository.findByEmail(userRequestDTO.getEmail())
                .filter(user -> !user.getPublicId().equals(publicId))
                .ifPresent(user -> {
                    throw new AlreadyExistException(
                            "L'email est déjà associé à un compte."
                    );
                });

        existingUser.setFirstname(formatName(userRequestDTO.getFirstname()));
        existingUser.setLastname(formatName(userRequestDTO.getLastname()));
        existingUser.setEmail(userRequestDTO.getEmail());

        return userMapper.userToResponseDTO(userRepository.save(existingUser));
    }

    /**
     * Crée un nouvel utilisateur.
     * Vérifie si l'email est déjà associé à un compte existant.
     *
     * @param userRequestDTO les informations nécéssaire pour créer l'utilisateur.
     * @return l'utilisateur créé
     * @throws AlreadyExistException    si l'email est déjà associé à un compte.
     * @throws IllegalArgumentException si le mot de passe est absent ou fait moins de 12 caractères.
     */
    public UserResponseDTO createUser(UserRequestDTO userRequestDTO) {

        String email = generateEmail(userRequestDTO.getFirstname(), userRequestDTO.getLastname());

        userRequestDTO.setFirstname(formatName(userRequestDTO.getFirstname()));
        userRequestDTO.setLastname(formatName(userRequestDTO.getLastname()));

        userRepository.findByEmail(email).ifPresent(existingUser -> {
            throw new AlreadyExistException("L'email est déjà associé à un compte.");
        });

        String rawPassword = userRequestDTO.getPassword();
        if (rawPassword == null || rawPassword.length() < 12) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins 12 caractères.");
        }

        userRequestDTO.setEmail(email);

        User user = userMapper.requestDTOToUser(userRequestDTO);

        user.setActive(true);
        user.setPassword(passwordEncoder.encode(rawPassword));   // seul le hash BCrypt est enregistré

        return userMapper.userToResponseDTO(userRepository.save(user));
    }

    /**
     * Méthode en charge d'ajouter un rôle à un utilisateur existant.
     *
     * @param userPublicId l'UUID public d'un utilisateur
     * @param roleRequestDTO le rôle à ajouter à l'utilisateur.
     * @return un utilisateur avec un rôle ajouté
     * @throws NotFoundException 'Utilisateur introuvable'
     */
    @Transactional
    public UserResponseDTO addRole(UUID userPublicId, RoleRequestDTO roleRequestDTO) {
        User user = userRepository.findByPublicId(userPublicId)
                .orElseThrow(() -> new NotFoundException("Utilisateur introuvable"));

        Role role = roleService.getRoleByName(roleRequestDTO.getName());
        user.getRoles().add(role);

        return userMapper.userToResponseDTO(userRepository.save(user));
    }
}
